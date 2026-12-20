// Device separation is a UI/privacy boundary, not encryption against OS/browser-profile access.
const prefix = "adigun-simulator";
export const LEGACY_DEVICE_PROJECT_KEY = "adigun-simulator.project.v1";
export function deviceProjectNamespace(owner = "guest") {
  if (typeof owner !== "string" || !owner || owner.length > 200) throw new TypeError("A stable account ID is required.");
  return owner === "guest" ? "guest" : `user:${encodeURIComponent(owner)}`;
}
export function createAccountProjectScope({ storage = globalThis.localStorage } = {}) {
  let owner = "guest", generation = 0;
  const memoryDrafts = new Map();
  const key = (kind, who = owner) => `${prefix}.${kind}.${deviceProjectNamespace(who)}.v1`;
  return Object.freeze({
    get owner() { return owner; },
    get generation() { return generation; },
    get savedKey() { return owner === "guest" ? LEGACY_DEVICE_PROJECT_KEY : key("project"); },
    get recentDatabase() { return owner === "guest" ? `${prefix}-recent-projects` : `${prefix}-recent-projects.${deviceProjectNamespace(owner)}`; },
    capture() { const ticket = generation; return () => ticket === generation; },
    transition(state, serializedDraft = null) {
      if (state.status === "loading") return { changed:false, persisted:true };
      const next = state.status === "signed-in" && typeof state.user?.id === "string" && state.user.id ? state.user.id : "guest";
      if (next === owner) return { changed:false, persisted:true };
      deviceProjectNamespace(next);
      let persisted = true;
      if (typeof serializedDraft === "string") {
        memoryDrafts.set(owner, serializedDraft);
        try { storage.setItem(key("draft"), serializedDraft); } catch { persisted = false; }
      }
      owner = next;
      generation++;
      return { changed:true, persisted };
    },
    readDraft({ guestImport = false } = {}) {
      const source = guestImport ? "guest" : owner;
      const remembered = memoryDrafts.get(source);
      if (remembered !== undefined) return remembered;
      try {
        return storage.getItem(key("draft", source)) ?? (source === "guest" ? storage.getItem(LEGACY_DEVICE_PROJECT_KEY) : null);
      } catch { return null; }
    }
  });
}
