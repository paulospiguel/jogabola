export type CallupType = "game" | "training" | "challenge";

// Existing sessions predate the type column. Never override an explicit choice.
export function resolveEventType(
  title: string,
  declared?: CallupType | null,
): CallupType {
  if (declared) return declared;
  if (
    /treino|entrenamiento|entraînement|training|treinar|pré-época|pre-season|tático|preparação/i.test(
      title,
    )
  )
    return "training";
  if (/desafio|challenge|défi|desafío/i.test(title)) return "challenge";
  return "game";
}
