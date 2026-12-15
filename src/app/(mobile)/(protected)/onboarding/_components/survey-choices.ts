export function toggleSurveyChoice(choices: string[], value: string) {
  if (choices.includes(value))
    return choices.filter(choice => choice !== value);
  if (choices.length >= 3) return choices;
  return [...choices, value];
}
