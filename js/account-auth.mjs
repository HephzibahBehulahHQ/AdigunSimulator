import { createClient } from "./vendor/supabase-sdk.mjs";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-public-config.mjs";

const trialMarker = "adigun-simulator.guest-started.v1";
const maximumGuestMs = 240_000;

export function createAccountClient({
  create = createClient,
  url = SUPABASE_URL,
  publishableKey = SUPABASE_PUBLISHABLE_KEY
} = {}) {
  if (!url || !publishableKey) throw new Error("Account authentication is not configured.");
  return create(url, publishableKey, {
    auth: {
      autoRefreshToken: true,
      detectSessionInUrl: false,
      flowType: "pkce",
      persistSession: true,
      storageKey: "adigun-simulator.auth.v1"
    }
  });
}

export function createAccountSession(client, {
  onState = () => {},
  fetchImpl = globalThis.fetch,
  storage = globalThis.localStorage
} = {}) {
  let current = { status: "loading", user: null, event: "INITIAL_SESSION" };
  let subscription;
  let initializePromise;
  let revision = 0;
  let guestTimer;
  let revalidation;
  let disposed = false;
  let installing = null;
  let resumePromise;

  const publish = (event, status, user = null) => {
    clearTimeout(guestTimer);
    current = { status, user, event };
    onState(current);
    return current;
  };
  const requireData = ({ data, error }) => {
    if (error) throw error;
    return data;
  };

  async function publishSession(event, session, allowGuestImport) {
    const request = ++revision;
    try {
      const user = session?.user;
      if (!user) return publish(event, "account-required");
      if (user.is_anonymous) return publish(event, "account-required");
      const verified = requireData(await client.rpc("adigun_simulator_has_verified_product_session")) === true;
      if (request !== revision) return current;
      if (!verified) return publish(event, "account-required");
      storage?.setItem(trialMarker, "1");
      // Only a directly verified, still-consenting sign-in may transfer this page's draft.
      const transfer = allowGuestImport?.(user) === true;
      return publish(transfer ? "GUEST_IMPORT_VERIFIED" : event, "signed-in", user);
    } catch {
      return request === revision ? publish("ERROR", "unavailable") : current;
    }
  }

  async function initializeSession() {
    const request = revision;
    const { session } = requireData(await client.auth.getSession());
    if (disposed || request !== revision) return current;
    if (session) return publishSession("INITIAL_SESSION", session);
    const remembered = Boolean(storage?.getItem(trialMarker));
    const started = performance.now();
    const trial = await accountRequest({ step:"guest", allowStart:!remembered });
    if (disposed || request !== revision) return current;
    if (trial.step !== "guest" || !Number.isInteger(trial.remainingMs) || trial.remainingMs < 0 || trial.remainingMs > maximumGuestMs) {
      throw new Error("Invalid guest trial");
    }
    storage?.setItem(trialMarker, "1");
    const remaining = trial.remainingMs - (performance.now() - started);
    if (remaining <= 0) return publish("INITIAL_SESSION", "guest-expired");
    const state = publish("INITIAL_SESSION", "guest");
    guestTimer = setTimeout(() => publish("GUEST_EXPIRED", "guest-expired"), remaining);
    return state;
  }

  async function accountRequest(payload) {
    const response = await fetchImpl("/api/account", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 429) {
      const error = new Error("wait-and-retry");
      const seconds = response.headers.get("Retry-After");
      if (/^[1-9]\d{0,8}$/.test(seconds)) error.retryAfter = Number(seconds);
      throw error;
    }
    if (!response.ok) throw new Error(result.error || "account-unavailable");
    return result;
  }

  return Object.freeze({
    get state() { return current; },
    initialize() {
      if (initializePromise) return initializePromise;
      subscription = client.auth.onAuthStateChange((event, session) => {
        if (event === "INITIAL_SESSION") return;
        // setSession synchronously notifies this tab before it resolves. Keep
        // this single local notification distinct from a peer account switch.
        if (event === "SIGNED_IN" && installing?.access_token &&
            session?.access_token === installing.access_token) {
          publish("OTP_SESSION_CHECK", "loading");
          return;
        }
        const ticket = ++revision;
        if ((session?.user?.id ?? null) !== (current.user?.id ?? null) || event === "SIGNED_IN" || event === "SIGNED_OUT") publish("ACCOUNT_SWITCH_CHECK", "loading");
        // Suspend synchronously; network verification runs after the provider releases its lock.
        setTimeout(() => { if (subscription && ticket === revision) void publishSession(event, session); }, 0);
      }).data?.subscription;
      const request = revision;
      initializePromise = initializeSession()
        .catch(() => request === revision && !disposed ? publish("ERROR", "unavailable") : current);
      return initializePromise;
    },

    async begin(mode, email, password) {
      const result = await accountRequest({ step: "begin", mode, email: email.trim(), password });
      if (result.step !== "verify") throw new Error("account-unavailable");
    },

    async verify(code, allowGuestImport) {
      const request = revision;
      const result = await accountRequest({ step: "verify", code: code.trim() });
      if (disposed || request !== revision) throw new Error("account-changed");
      if (result.step === "signed-in") {
        installing = result.session;
        try {
          const data = requireData(await client.auth.setSession(result.session));
          if (disposed || request !== revision) throw new Error("account-changed");
          installing = null;
          const state = await publishSession("SIGNED_IN", data.session, allowGuestImport);
          if (state.status !== "signed-in") throw new Error("account-unavailable");
        } catch (error) {
          if (!disposed && request === revision) publish("ERROR", "unavailable");
          throw error;
        } finally { if (installing === result.session) installing = null; }
      } else if (result.step !== "registered" && result.step !== "password-reset") {
        throw new Error("account-unavailable");
      }
      return result.step;
    },

    // Recheck only this product's verification. Never sign out the provider or
    // touch local project data when an administrator revokes product access.
    revalidate() {
      if (disposed || current.status !== "signed-in") return Promise.resolve(false);
      if (revalidation) return revalidation;
      const request = ++revision;
      revalidation = (async () => {
        try {
          const { session } = requireData(await client.auth.getSession());
          if (disposed || request !== revision) return false;
          const state = await publishSession("PRODUCT_ACCESS_CHECK", session);
          return !disposed && revision === request + 1 && state.status === "signed-in";
        } catch {
          if (!disposed && request === revision) publish("ERROR", "unavailable");
          return false;
        }
      })().finally(() => { revalidation = null; });
      return revalidation;
    },

    resume() {
      if (disposed) return Promise.resolve(current);
      if (resumePromise) return resumePromise;
      ++revision;
      publish("BFCACHE_REVALIDATE", "loading");
      resumePromise = initializeSession().catch(() => publish("ERROR", "unavailable")).finally(() => { resumePromise = null; });
      return resumePromise;
    },

    async signOut() {
      ++revision;
      // Conceal private work before fallible provider cleanup, including offline logout.
      publish("SIGNED_OUT", "account-required");
      requireData(await client.auth.signOut({ scope: "local" }));
    },

    dispose() {
      disposed = true;
      ++revision;
      clearTimeout(guestTimer);
      subscription?.unsubscribe?.();
      subscription = null;
    }
  });
}
