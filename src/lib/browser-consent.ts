import {
  ANALYTICS_CONSENT_CHANGE_EVENT,
  CONSENT_MAX_AGE_MS,
  CONSENT_SETTINGS_COOKIE,
  type ConsentSettings,
  type ConsentStatus,
  createConsentRecord,
  parseConsentRecord,
} from "./consent";

// Storage may remain readable even when the browser refuses writes and deletions.
// Ignore the stale decision in this page until a new decision is safely stored.
let lastWriteFailed = false;

export function readPreferences() {
  if (lastWriteFailed) return null;
  try {
    return parseConsentRecord(localStorage.getItem(CONSENT_SETTINGS_COOKIE));
  } catch {
    return null;
  }
}

function setCookie(name: string, value: string, seconds: number) {
  // biome-ignore lint/suspicious/noDocumentCookie: Server analytics must read the same decision.
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${seconds}; SameSite=Lax; Secure`;
}

export function storePreferences(
  status: ConsentStatus,
  settings: ConsentSettings,
) {
  const record = createConsentRecord(status, settings);
  const json = JSON.stringify(record);
  const seconds = CONSENT_MAX_AGE_MS / 1000;
  try {
    setCookie("cookie-consent", status, seconds);
    setCookie(CONSENT_SETTINGS_COOKIE, json, seconds);
    // Privacy mode can drop writes without throwing an exception.
    const key = `${CONSENT_SETTINGS_COOKIE}=`;
    const stored = document.cookie
      .split(/;\s*/)
      .find(item => item.startsWith(key));
    if (stored !== key + encodeURIComponent(json))
      throw new Error("Cookie unavailable");
    // Keep the existing keys. Publish to other tabs only after writing the record.
    localStorage.setItem("cookie-consent", status);
    localStorage.setItem("cookie-consent-version", String(record.version));
    localStorage.setItem("cookie-consent-record", json);
    localStorage.setItem(CONSENT_SETTINGS_COOKIE, json);
    if (localStorage.getItem(CONSENT_SETTINGS_COOKIE) !== json)
      throw new Error("Storage unavailable");
    lastWriteFailed = false;
    return true;
  } catch {
    lastWriteFailed = true;
    // A failed update must not leave the previous analytics opt-in active.
    try {
      localStorage.removeItem(CONSENT_SETTINGS_COOKIE);
      localStorage.removeItem("cookie-consent");
      localStorage.removeItem("cookie-consent-version");
      localStorage.removeItem("cookie-consent-record");
    } catch {
      /* Storage can be disabled. */
    }
    try {
      setCookie(CONSENT_SETTINGS_COOKIE, "", 0);
      setCookie("cookie-consent", "", 0);
    } catch {
      /* Cookies can be disabled independently. */
    }
    return false;
  } finally {
    window.dispatchEvent(new Event(ANALYTICS_CONSENT_CHANGE_EVENT));
  }
}
