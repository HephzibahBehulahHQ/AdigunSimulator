import { readAccountSessionInfo } from "./account-session-proof.mjs";
import { createClient } from "./vendor/supabase-sdk.mjs";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabase-public-config.mjs";

const trialMarker = "adigun-simulator.guest-started.v1";
const logoutKey = "adigun-simulator.logout.v1";
const logoutCookie = "__Host-adigun-simulator-logout";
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
  events = globalThis.window,
  storage = globalThis.localStorage,
  sessionInfo = readAccountSessionInfo
} = {}) {
  let verifiedSession = null;
  let current = { status: "loading", user: null, event: "INITIAL_SESSION" };
  let subscription;
  let initializePromise;
  let revision = 0;
  let guestTimer;
  let revalidation;
  let disposed = false;
  let installing = null;
  let denied = null;
  let peers;
  function marker() {
    try {
      const match = globalThis.document?.cookie?.split("; ").find(item=>item.startsWith(logoutCookie+"="));
      if (match) return match.slice(logoutCookie.length+1);
    } catch { /* Local storage remains independently checked. */ }
    try {
      const saved = storage?.getItem?.(logoutKey);
      if (saved?.startsWith("logout-")) return saved;
      const compact = storage?.getItem?.(trialMarker);
      if (compact==="0") return "logout-unconfirmed";
      if (compact==="2") return "logout-done-compact";
    } catch { return "logout-unconfirmed"; }
    return null;
  }
  function persistMarker(value) {
    // Contains only a denial and a random event ID. It can never grant access.
    try {
      if (globalThis.document) document.cookie = logoutCookie+"="+(value??"")+"; Path=/; Secure; SameSite=Strict; Max-Age="+(value?31536000:0);
    } catch { /* Storage and memory still apply. */ }
    try {
      if (value) storage?.setItem(logoutKey,value);
      else storage?.removeItem?.(logoutKey);
    } catch { /* A full store may still allow a same-size replacement below. */ }
    // All three one-byte values are nonempty and prevent another trial.
    // Reuse the already allocated one-byte marker only if the new key and
    // secure cookie could not be written. Only verified OTP may reset it.
    try {
      if (value && !marker()) storage?.setItem(trialMarker,"0");
      if (!value && ["0","2"].includes(storage?.getItem?.(trialMarker))) storage.setItem(trialMarker,"1");
    } catch { /* The current tab stays locked. */ }
  }
  function lockEvent(value) {
    return value?.startsWith("logout-done-") ? "SIGNED_OUT" : "LOGOUT_UNCONFIRMED";
  }
  function peerLogout(value) {
    if (disposed || typeof value!=="string" || !value.startsWith("logout-") || denied===value) return;
    denied=value;
    ++revision;
    publish(lockEvent(value),"account-required");
  }
  const receiveStorage = event => {
    if (event.key===logoutKey) peerLogout(event.newValue);
    if (event.key===trialMarker && event.newValue==="0") peerLogout("logout-unconfirmed");
    if (event.key===trialMarker && event.newValue==="2") peerLogout("logout-done-compact");
  };
  let resumePromise;

  const publish = (event, status, user = null, proof = null) => {
    clearTimeout(guestTimer);
    if(status!=="signed-in")verifiedSession=null;
    current = { status, user, event, sessionEpoch:proof?.sessionEpoch??null, deadline:proof?.deadline??null };
    onState(current);
    return current;
  };
  const requireData = ({ data, error }) => {
    if (error) throw error;
    return data;
  };

  async function publishSession(event, session, allowGuestImport, interactive=false, markerAtVerify=null) {
    const held = denied || marker();
    if (held && !interactive) return publish(lockEvent(held),"account-required");
    const request = ++revision;
    try {
      const user = session?.user;
      if (!user) return publish(event, "account-required");
      if (user.is_anonymous) return publish(event, "account-required");
      const token=session.access_token;
      const verified = await sessionInfo(session);
      if (request !== revision || disposed) return current;
      // The SDK may have changed principals before delivering its queued event.
      const latest=requireData(await client.auth.getSession()).session;
      if (request !== revision || disposed) return current;
      if (!verified) return publish(event,"account-required");
      if ((verified.deadline!==undefined && performance.now()>=verified.deadline) || !token || latest?.access_token!==token || latest?.user?.id!==verified.userId || verified.userId!==user.id) return publish("ACCOUNT_SWITCH_CHECK", "account-required");
      if (interactive) {
        if (marker()!==markerAtVerify) return publish("ACCOUNT_SWITCH_CHECK","account-required");
        persistMarker(null);
        if (marker()) return publish("ERROR","unavailable");
        denied=null;
      }
      storage?.setItem(trialMarker, "1");
      // Only a directly verified, still-consenting sign-in may transfer this page's draft.
      const transfer = allowGuestImport?.(user) === true;
      verifiedSession={session:{access_token:token,user:{id:verified.userId}},proof:verified};
      const state=publish(transfer ? "GUEST_IMPORT_VERIFIED" : event, "signed-in", user, verified);
      if(Number.isFinite(verified.deadline))guestTimer=setTimeout(()=>{++revision;publish("PRODUCT_SESSION_EXPIRED","account-required");},Math.max(0,Math.min(2147483647,verified.deadline-performance.now())));
      return state;
    } catch {
      return request === revision ? publish("ERROR", "unavailable") : current;
    }
  }

  async function initializeSession() {
    const held = denied || marker();
    if (held && lockEvent(held)==="LOGOUT_UNCONFIRMED") return publish(lockEvent(held),"account-required");
    const request = revision;
    const { session } = requireData(await client.auth.getSession());
    if (disposed || request !== revision) return current;
    if (session) return publishSession("INITIAL_SESSION", session);
    const remembered = Boolean(storage?.getItem(trialMarker));
    const started = performance.now();
    const trial = await accountRequest({ step:"guest", allowStart:!held && !remembered });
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
    captureAccess() {
      const captured=verifiedSession;
      if(current.status!=="signed-in"||!captured)throw new Error("account-changed");
      const {session,proof}=captured;
      const privateClient=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{
        accessToken:async()=>session.access_token,
        auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
      });
      return {client:privateClient,userId:proof.userId,sessionEpoch:proof.sessionEpoch,
        isCurrent:async()=>{
          if(disposed||verifiedSession!==captured||current.status!=="signed-in"||denied||marker()||(Number.isFinite(proof.deadline)&&performance.now()>=proof.deadline))return false;
          const latest=requireData(await client.auth.getSession()).session;
          return verifiedSession===captured&&latest?.access_token===session.access_token&&latest?.user?.id===proof.userId;
        }};
    },
    initialize() {
      if (initializePromise) return initializePromise;
      events?.addEventListener("storage",receiveStorage);
      if (events && typeof events.BroadcastChannel==="function") {
        try {
          peers = new events.BroadcastChannel(logoutKey);
          peers.onmessage = event => peerLogout(event.data);
        } catch { /* Storage event fallback. */ }
      }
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
      const markerAtVerify = marker();
      const result = await accountRequest({ step: "verify", code: code.trim() });
      if (disposed || request !== revision) throw new Error("account-changed");
      if (result.step === "signed-in") {
        installing = result.session;
        try {
          const data = requireData(await client.auth.setSession(result.session));
          if (disposed || request !== revision) throw new Error("account-changed");
          installing = null;
          const state = await publishSession("SIGNED_IN", data.session, allowGuestImport, true, markerAtVerify);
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
      const id=crypto.randomUUID();
      const pending="logout-pending-"+id;
      denied=pending;
      publish("SIGNING_OUT","account-required");
      persistMarker(pending);
      try { peers?.postMessage(pending); } catch { /* Continue remote cleanup. */ }
      try {
        requireData(await client.auth.signOut({ scope: "local" }));
      } catch (error) {
        if (denied===pending && !disposed) publish("LOGOUT_UNCONFIRMED","account-required");
        throw error;
      }
      if (denied!==pending || disposed) return;
      if (storage?.getItem && marker()!==pending) {
        // Only update our compact denial, never a later sign-in or another attempt.
        if (marker()==="logout-unconfirmed") {
          try {
            if (storage.getItem(trialMarker)==="0") storage.setItem(trialMarker,"2");
          } catch { /* Denial still applies. */ }
          denied=marker() || pending;
          publish(lockEvent(denied),"account-required");
        }
        return;
      }
      denied="logout-done-"+id;
      persistMarker(denied);
      try { peers?.postMessage(denied); } catch { /* Deny marker persists. */ }
      publish("SIGNED_OUT","account-required");
    },

    dispose() {
      disposed = true;
      ++revision;
      clearTimeout(guestTimer);
      events?.removeEventListener("storage",receiveStorage);
      peers?.close();
      subscription?.unsubscribe?.();
      subscription = null;
    }
  });
}
