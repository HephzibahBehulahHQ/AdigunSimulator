export function createAccountUi({ document, account, translate, getLocale, onCloudSave = () => {}, onCloudManage = () => {}, onAccountState = () => {}, onDeviceDraft = () => {}, onGuestImport = () => {}, beforeSignOut = async () => true }) {
  const button = document.querySelector("#account-status");
  const dialog = document.querySelector("#account-dialog");
  const form = document.querySelector("#account-form");
  const email = document.querySelector("#account-email");
  const password = document.querySelector("#account-password");
  const passwordRow = document.querySelector("#account-password-row");
  const confirmRow = document.querySelector("#account-password-confirm-row");
  const confirmPassword = document.querySelector("#account-password-confirm");
  const codeRow = document.querySelector("#account-code-row");
  const code = document.querySelector("#account-code");
  const submit = document.querySelector("#account-submit");
  const modeToggle = document.querySelector("#account-mode-toggle");
  const forgot = document.querySelector("#account-forgot");
  const sessionPanel = document.querySelector("#account-session");
  const sessionEmail = document.querySelector("#account-session-email");
  const signOut = document.querySelector("#account-sign-out");
  const cloudSave = document.querySelector("#account-cloud-save");
  const cloudManage = document.querySelector("#account-cloud-manage");
  const message = document.querySelector("#account-message");
  const importRow = document.querySelector("#account-import-row");
  const importChoice = document.querySelector("#account-import-choice");
  let guestIntent = null;
  function cancelImport() {
    guestIntent = null;
    if (importChoice) importChoice.checked = false;
  }
  let mode = "sign-in";
  let busy = false;
  let awaitingCode = false;
  let renderedUserId = null;
  let actionGeneration = 0;

  const t = key => translate(getLocale(), key);
  const setMessage = value => { message.textContent = value; };

  function renderMode() {
    const recovery = mode === "recovery";
    const signUp = mode === "sign-up";
    if (importRow) importRow.hidden = awaitingCode || recovery || signUp;
    email.disabled = awaitingCode;
    passwordRow.hidden = awaitingCode;
    confirmRow.hidden = awaitingCode || (!signUp && !recovery);
    confirmPassword.required = !confirmRow.hidden;
    password.required = !awaitingCode;
    password.minLength = 12;
    password.autocomplete = signUp || recovery ? "new-password" : "current-password";
    codeRow.hidden = !awaitingCode;
    code.required = awaitingCode;
    submit.textContent = t(awaitingCode ? "accountVerifyCode" : recovery ? "accountSubmitReset" : signUp ? "accountSubmitSignUp" : "accountSubmitSignIn");
    modeToggle.textContent = t(awaitingCode || signUp || recovery ? "accountBackToSignIn" : "accountModeSignUp");
    forgot.hidden = awaitingCode || signUp || recovery;
  }

  function selectMode(next) {
    cancelImport();
    mode = next;
    awaitingCode = false;
    password.value = "";
    confirmPassword.value = "";
    code.value = "";
    setMessage("");
    renderMode();
  }

  function renderSession(state) {
    if (["SIGNING_OUT", "LOGOUT_UNCONFIRMED", "SIGNED_IN", "ACCOUNT_SWITCH_CHECK", "SIGNED_OUT", "BFCACHE_REVALIDATE", "ERROR", "GUEST_EXPIRED"].includes(state.event)) cancelImport();
    const signedIn = state.status === "signed-in";
    const nextUserId = signedIn ? state.user?.id ?? null : null;
    if (nextUserId !== renderedUserId) {
      actionGeneration++;
      setBusy(false);
      selectMode("sign-in");
      email.value = "";
    }
    renderedUserId = nextUserId;
    if (!signedIn) sessionEmail.textContent = "";
    const guest = state.status === "guest";
    button.dataset.authState = signedIn ? "signed-in" : guest ? "guest" : state.status;
    button.setAttribute("aria-label", t(signedIn ? "accountSignedInAria" : "accountGuestAria"));
    button.title = t(signedIn ? "accountSignedInTooltip" : "accountGuestTooltip");
    sessionPanel.hidden = !signedIn;
    const identity = document.querySelector("#account-identity");
    if (identity) identity.hidden = !signedIn;
    form.hidden = signedIn;
    if (signedIn) {
      sessionEmail.textContent = state.user.email ?? "";
      setMessage("");
    } else if (state.event === "LOGOUT_UNCONFIRMED") {
      setMessage(t("accountLogoutUnconfirmed"));
    } else if (state.event === "SIGNED_OUT") {
      setMessage(t("accountSignedOut"));
    } else if (state.status === "unavailable") {
      setMessage(t("accountUnavailable"));
    }
    cloudSave.hidden = state.status !== "signed-in";
    cloudManage.hidden = state.status !== "signed-in";
    onAccountState(state);
  }

  function renderState(state) { renderSession(state); }

  button.addEventListener("click", () => {
    if (!awaitingCode) selectMode("sign-in");
    renderSession(account.state);
    dialog.showModal();
    if (account.state.status !== "signed-in") (awaitingCode ? code : email).focus();
  });
  dialog.querySelector("[data-account-close]").addEventListener("click", () => dialog.close());
  modeToggle.addEventListener("click", () => {
    selectMode(awaitingCode || mode !== "sign-in" ? "sign-in" : "sign-up");
    email.focus();
  });
  forgot.addEventListener("click", () => {
    selectMode("recovery");
    email.focus();
  });
  signOut.addEventListener("click", async () => {
    if (busy) return;
    const generation = actionGeneration;
    setBusy(true);
    try {
      if (!await beforeSignOut() || generation !== actionGeneration) return;
      await account.signOut();
      if (account.state.event === "SIGNED_OUT") setMessage(t("accountSignedOut"));
    } catch {
      if (account.state.event === "LOGOUT_UNCONFIRMED") setMessage(t("accountLogoutUnconfirmed"));
      else if (generation === actionGeneration) setMessage(t("accountAuthError"));
    }
    finally { if (generation === actionGeneration) setBusy(false); }
  });
  document.querySelector("#account-device-draft")?.addEventListener("click", () => onDeviceDraft());
  document.querySelector("#account-guest-import")?.addEventListener("click", () => onGuestImport());
  dialog.addEventListener("close", () => { cancelImport(); password.value = ""; confirmPassword.value = ""; button.focus(); });
  cloudSave.addEventListener("click", () => onCloudSave());
  cloudManage.addEventListener("click", () => onCloudManage());
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy) return;
    const passwordValue = password.value;
    if (!awaitingCode && mode !== "sign-in" && passwordValue !== confirmPassword.value) {
      setMessage(t("accountPasswordsMismatch"));
      confirmPassword.focus();
      return;
    }
    const generation = actionGeneration;
    setBusy(true);
    setMessage("");
    try {
      if (awaitingCode) {
        const intent = guestIntent;
        const result = await account.verify(code.value, user =>
          !!intent && guestIntent === intent && dialog.open && Date.now() < intent.expires &&
          user.email?.toLowerCase() === intent.email
        );
        if (generation !== actionGeneration) return;
        selectMode("sign-in");
        if (result === "signed-in") renderSession(account.state);
        else {
          setMessage(t(result === "registered" ? "accountRegistrationVerified" : "accountPasswordUpdated"));
          password.focus();
        }
      } else {
        const intent = mode === "sign-up" ? "register" : mode === "recovery" ? "reset-password" : "sign-in";
        guestIntent = intent === "sign-in" && importChoice?.checked
          ? { email:email.value.trim().toLowerCase(), expires:Date.now()+600000 } : null;
        await account.begin(intent, email.value, passwordValue);
        if (generation !== actionGeneration) return;
        awaitingCode = true;
        password.value = "";
        confirmPassword.value = "";
        renderMode();
        setMessage(t("accountCodeSent"));
        code.focus();
      }
    } catch (error) {
      if (generation !== actionGeneration) return;
      cancelImport();
      const messageKey = {
        "invalid-or-expired-email-code": "accountInvalidCode",
        "invalid-product-credentials": "accountInvalidCredentials",
        "wait-and-retry": "accountRetryLater"
      }[error.message];
      setMessage(messageKey === "accountRetryLater" && Number.isSafeInteger(error.retryAfter)
        ? t("accountRetrySeconds").replace("{seconds}", String(error.retryAfter))
        : t(messageKey || "accountAuthError"));
    }
    finally { if (generation === actionGeneration) setBusy(false); }
  });

  function setBusy(value) {
    busy = value;
    submit.disabled = value;
    signOut.disabled = value;
    modeToggle.disabled = value;
    forgot.disabled = value;
    button.disabled = value;
  }

  renderMode();
  renderState(account.state);
  return Object.freeze({
    renderState,
    refreshLocale: renderMode,
    dispose() {
      account.dispose();
    }
  });
}
