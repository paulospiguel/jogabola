/**
 * The passkey suggestion is shown once, after the user has completed a first
 * real action (creating an event). Nothing is shown before that, and the
 * decision (accept, skip or close) is stored so it is never repeated.
 */
export const PASSKEY_ELIGIBLE_KEY = "jogabola-passkey-prompt-eligible";

export function markPasskeyPromptEligible() {
  try {
    localStorage.setItem(PASSKEY_ELIGIBLE_KEY, "true");
  } catch {
    // Storage can be unavailable (private mode); the prompt is optional.
  }
}
