export type SeasonStatus = "active" | "finished";

export const SEASONS = [
  {
    year: "2024/25",
    status: "active" as SeasonStatus,
    v: 11,
    e: 4,
    d: 3,
    pts: 37,
    pos: 2,
    champion: false,
  },
  {
    year: "2023/24",
    status: "finished" as SeasonStatus,
    v: 16,
    e: 5,
    d: 5,
    pts: 53,
    pos: 1,
    champion: true,
  },
  {
    year: "2022/23",
    status: "finished" as SeasonStatus,
    v: 12,
    e: 7,
    d: 7,
    pts: 43,
    pos: 3,
    champion: false,
  },
  {
    year: "2021/22",
    status: "finished" as SeasonStatus,
    v: 9,
    e: 8,
    d: 7,
    pts: 35,
    pos: 5,
    champion: false,
  },
] as const;

export const RECENT_RESULTS = [
  { opp: "Sporting C", home: true, r: "E", score: "1-1", date: "2025-04-12" },
  { opp: "Benfica B", home: false, r: "V", score: "3-1", date: "2025-04-05" },
  { opp: "Porto B", home: true, r: "D", score: "0-2", date: "2025-03-27" },
  { opp: "Académica", home: false, r: "V", score: "2-0", date: "2025-03-15" },
  { opp: "Belenenses", home: true, r: "V", score: "4-1", date: "2025-03-01" },
] as const;

export const RESULT_STYLE: Record<string, { text: string; bg: string }> = {
  V: { text: "text-arena-success", bg: "bg-arena-success/10" },
  E: { text: "text-arena-warning", bg: "bg-arena-warning/10" },
  D: { text: "text-arena-danger", bg: "bg-arena-danger/10" },
};
