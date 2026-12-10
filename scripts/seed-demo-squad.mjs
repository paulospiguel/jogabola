// Dev-only synthetic squad: 1 team ("Os Lobos FC"), 1 captain + 13 athletes,
// self-assessments (one athlete left unrated on purpose), 8 past sessions with
// mixed attendance and 2 upcoming ones. Re-running replaces the previous demo.
// Refuses to run against a non-local database host.
//
//   pnpm db:seed:demo
//
// Sign in at http://localhost:3000 with capitao.demo@jogabola.test and read
// the code in Mailpit (http://localhost:8025).
import postgres from "postgres";

if (!process.env.DATABASE_URL) {
  try {
    process.loadEnvFile();
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required.");

const hostname = new URL(databaseUrl).hostname.toLowerCase();
const localHosts = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "postgres"]);
if (!localHosts.has(hostname) || process.env.NODE_ENV === "production") {
  throw new Error(`Refusing to seed synthetic data on host: ${hostname}`);
}

const EMAIL_DOMAIN = "jogabola.test";
const TEAM_SLUG = "demo-os-lobos-fc";

// [name, position, skills: finishing, defense, passing, pace, physical, technique, goalkeeping]
const SQUAD = [
  ["Rui Tavares", "MID", [6, 6, 8, 6, 6, 7, null]],
  ["Tiago Mendes", "FWD", [9, 3, 6, 8, 6, 8, null]],
  ["Diogo Ferreira", "GK", [2, 5, 6, 5, 6, 4, 8]],
  ["Bruno Almeida", "DEF", [3, 8, 6, 6, 8, 5, null]],
  ["Pedro Marques", "MID", [6, 5, 9, 6, 5, 8, null]],
  ["João Sousa", "DEF", [3, 7, 5, 7, 7, 5, null]],
  ["Miguel Costa", "FWD", [8, 3, 5, 9, 5, 7, null]],
  ["André Pinto", "MID", [5, 6, 7, 5, 8, 6, null]],
  ["Nuno Faria", "DEF", [2, 8, 5, 5, 8, 4, null]],
  ["Hugo Pires", "FWD", [7, 4, 5, 7, 7, 6, null]],
  ["Ricardo Lopes", "MID", [5, 5, 6, 7, 6, 6, null]],
  ["Filipe Rocha", "DEF", [3, 7, 6, 6, 6, 5, null]],
  ["Gonçalo Dias", "MID", [6, 4, 7, 6, 5, 7, null]],
  ["Vasco Neves", "FWD", null], // no self-assessment: exercises the empty state
];

const slug = name =>
  name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".");
const users = SQUAD.map(([name, position, skills], i) => ({
  id: `demo-squad-${i + 1}`,
  name,
  position,
  skills,
  email: i === 0 ? `capitao.demo@${EMAIL_DOMAIN}` : `${slug(name)}@${EMAIL_DOMAIN}`,
}));
const IDS = users.map(u => u.id);
const EMAILS = users.map(u => u.email);

// Small deterministic PRNG so every run produces the same attendance.
let seed = 20261130;
const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};

const sql = postgres(databaseUrl, { max: 1, onnotice: () => {} });
const DAY = 86_400_000;

try {
  await sql.begin(async tx => {
    await tx`DELETE FROM teams WHERE slug = ${TEAM_SLUG} OR owner_id IN ${tx(IDS)}`;
    await tx`DELETE FROM "user" WHERE id IN ${tx(IDS)} OR email IN ${tx(EMAILS)}`;

    for (const u of users) {
      await tx`
        INSERT INTO "user" (id, name, email, email_verified, role, onboarding_completed, locale)
        VALUES (${u.id}, ${u.name}, ${u.email}, true, ${u.id === IDS[0] ? "captain" : "athlete"}, true, 'pt')
      `;
    }

    const [{ id: teamId }] = await tx`
      INSERT INTO teams (name, slug, owner_id, location, category, home_ground)
      VALUES ('Os Lobos FC', ${TEAM_SLUG}, ${IDS[0]}, 'Lisboa', 'Sénior', 'Pavilhão Municipal')
      RETURNING id
    `;

    for (const u of users) {
      await tx`
        INSERT INTO team_members (team_id, player_id, role, position, status)
        VALUES (${teamId}, ${u.id}, 'player', ${u.position}, 'confirmed')
      `;
      if (!u.skills) continue;
      const [fin, def, pas, pac, phy, tec, gk] = u.skills;
      const values = [fin, def, pas, pac, phy, tec, ...(gk == null ? [] : [gk])];
      const overall = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
      await tx`
        INSERT INTO player_ratings
          (user_id, primary_position, finishing, defense, passing, pace, physical, technique, goalkeeping, overall)
        VALUES (${u.id}, ${u.position}, ${fin}, ${def}, ${pas}, ${pac}, ${phy}, ${tec}, ${gk}, ${overall})
      `;
    }

    // 8 past Saturdays/Wednesdays + 2 upcoming sessions.
    const now = Date.now();
    const sessions = [];
    for (let i = 8; i >= 1; i -= 1) sessions.push({ at: now - i * 4 * DAY, past: true });
    for (let i = 1; i <= 2; i += 1) sessions.push({ at: now + i * 3 * DAY, past: false });

    for (const [index, s] of sessions.entries()) {
      const startsAt = new Date(s.at);
      startsAt.setUTCHours(21, 0, 0, 0);
      const title = index % 2 === 0 ? "Sábado · Campo 2" : "Quarta · Treino";
      const [{ id: sessionId }] = await tx`
        INSERT INTO match_sessions (team_id, title, location, starts_at, capacity, status)
        VALUES (${teamId}, ${title}, 'Pavilhão Municipal', ${startsAt.toISOString()}, 14,
                ${s.past ? "confirmed" : "scheduled"})
        RETURNING id
      `;
      for (const [i, u] of users.entries()) {
        // Every athlete gets a different reliability so the form strips differ.
        const reliability = 0.95 - (i % 7) * 0.09;
        const r = rand();
        if (!s.past && r > 0.85) continue; // some still without an answer
        const status = r < reliability ? "confirmed" : r < reliability + 0.07 ? "reserve" : "rejected";
        await tx`
          INSERT INTO attendance (match_session_id, player_id, status)
          VALUES (${sessionId}, ${u.id}, ${status})
        `;
      }
    }
  });
  console.log(
    `Seeded "Os Lobos FC": ${users.length} athletes, 10 sessions.\n` +
      `Sign in as capitao.demo@${EMAIL_DOMAIN} and read the code at http://localhost:8025`,
  );
} finally {
  await sql.end();
}
