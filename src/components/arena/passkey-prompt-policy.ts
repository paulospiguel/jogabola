export const MAX_PROMPT_ATTEMPTS = 3;

interface PromptHistory {
  /** How many times the prompt has already been shown to this person. */
  attempts: number;
  refused: boolean;
  skippedThisSession: boolean;
}

export function shouldOfferPasskey({
  attempts,
  refused,
  skippedThisSession,
}: PromptHistory) {
  return !refused && !skippedThisSession && attempts < MAX_PROMPT_ATTEMPTS;
}

/** The first time a simple "not now" is enough. */
export function canRefuseForever(attempts: number) {
  return attempts > 1;
}
