import { readFileSync } from "node:fs";
import { clubTeamReport } from "../src/lib/club-team-measurement";

try {
  const aggregate: unknown = JSON.parse(readFileSync(0, "utf8"));
  console.log(JSON.stringify(clubTeamReport(aggregate), null, 2));
} catch (error) {
  // Never echo parser diagnostics or the export, even for malformed files.
  console.error(
    error instanceof Error && error.message === "INCOMPARABLE_PERIODS"
      ? "Confirma as versões, as semanas completas, a separação dos períodos e os sete dias de acompanhamento."
      : "Verifica o formato, o consentimento, a equivalência das definições e as contagens agregadas.",
  );
  process.exitCode = 1;
}
