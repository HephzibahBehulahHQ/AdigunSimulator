// View lifecycle only. Native account verification, leases and project state remain owned by the account session.
export function createStudioAccountLifecycle(account) {
  let initialization;
  return Object.freeze({
    enter() {
      if (!initialization) { initialization = account.initialize(); return initialization; }
      return Promise.resolve(initialization).then(() => account.revalidate());
    },
    refresh(inStudio, visible) {
      if (!initialization || !inStudio || !visible) return Promise.resolve(false);
      return account.revalidate();
    }
  });
}
