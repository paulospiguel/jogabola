import { db } from "../src/db/client";
import { weeklyTeamActivation } from "../src/db/queries/weekly-team-activation";

async function main() {
  const [week, ...excludedTeams] = process.argv.slice(2);
  if (!week || excludedTeams.some(id => !/^[1-9]\d*$/.test(id))) {
    console.error(
      "Uso: pnpm exec tsx scripts/report-weekly-team-activation.ts AAAA-MM-DD [IDs de equipas de teste]",
    );
    process.exitCode = 1;
    return;
  }
  console.log(
    JSON.stringify(
      await weeklyTeamActivation(db, week, excludedTeams.map(Number)),
    ),
  );
}

main()
  .catch(() => {
    console.error("Não foi possível gerar o relatório semanal.");
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
