import { readFileSync } from "node:fs";
import { arenaReport } from "../src/lib/arena-measurement";

try {
  const cutoff = Date.parse(process.argv[2] ?? "");
  const rows: unknown = JSON.parse(readFileSync(0, "utf8"));
  if (!Number.isFinite(cutoff) || !Array.isArray(rows)) throw new Error();
  console.log(JSON.stringify(arenaReport(rows, cutoff), null, 2));
} catch {
  // Parsing errors must never expose the source export.
  console.error(
    "Indica a data de corte em ISO 8601 e fornece uma lista JSON pela entrada padrão.",
  );
  process.exitCode = 1;
}
