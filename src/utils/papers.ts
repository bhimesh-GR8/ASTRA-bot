// All known CAIE A-Level subject codes + common aliases students actually type
const SUBJECT_MAP: Record<string, { code: string; name: string }> = {
  // Mathematics
  "9709": { code: "9709", name: "Mathematics" },
  math: { code: "9709", name: "Mathematics" },
  maths: { code: "9709", name: "Mathematics" },
  mathematics: { code: "9709", name: "Mathematics" },
  "further math": { code: "9231", name: "Further Mathematics" },
  "9231": { code: "9231", name: "Further Mathematics" },

  // Physics
  "9702": { code: "9702", name: "Physics" },
  phy: { code: "9702", name: "Physics" },
  phys: { code: "9702", name: "Physics" },
  physics: { code: "9702", name: "Physics" },

  // Chemistry
  "9701": { code: "9701", name: "Chemistry" },
  chem: { code: "9701", name: "Chemistry" },
  chemistry: { code: "9701", name: "Chemistry" },

  // Biology
  "9700": { code: "9700", name: "Biology" },
  bio: { code: "9700", name: "Biology" },
  biology: { code: "9700", name: "Biology" },

  // Computer Science
  "9618": { code: "9618", name: "Computer Science" },
  cs: { code: "9618", name: "Computer Science" },
  "comp sci": { code: "9618", name: "Computer Science" },
  "computer science": { code: "9618", name: "Computer Science" },

  // Business
  "9609": { code: "9609", name: "Business" },
  biz: { code: "9609", name: "Business" },
  business: { code: "9609", name: "Business" },

  // Economics
  "9708": { code: "9708", name: "Economics" },
  eco: { code: "9708", name: "Economics" },
  econ: { code: "9708", name: "Economics" },
  economics: { code: "9708", name: "Economics" },

  // Psychology
  "9990": { code: "9990", name: "Psychology" },
  psych: { code: "9990", name: "Psychology" },
  psychology: { code: "9990", name: "Psychology" },

  // English
  "9093": { code: "9093", name: "English Language" },
  english: { code: "9093", name: "English Language" },
  "eng lang": { code: "9093", name: "English Language" },
  "9695": { code: "9695", name: "English Literature" },
  "eng lit": { code: "9695", name: "English Literature" },

  // Accounting
  "9706": { code: "9706", name: "Accounting" },
  acc: { code: "9706", name: "Accounting" },
  accounting: { code: "9706", name: "Accounting" },

  // Sociology
  "9699": { code: "9699", name: "Sociology" },
  soc: { code: "9699", name: "Sociology" },
  sociology: { code: "9699", name: "Sociology" },
};

// Resolve a user's input (sloppy or precise) to a subject code + name
export function resolveSubject(input: string): { code: string; name: string } | null {
  const key = input.toLowerCase().trim();
  return SUBJECT_MAP[key] ?? null;
}

// Returns all known subject aliases for autocomplete
export function allSubjectAliases(): string[] {
  return Object.keys(SUBJECT_MAP);
}

// ────────────────────────────────────────────────────────────
// Paper code normaliser
// Students type stuff like "p1", "P1", "paper1", "paper 1"
// ────────────────────────────────────────────────────────────

export function normalisePaperCode(input: string): string {
  const clean = input.toLowerCase().replace(/\s+/g, "").replace("paper", "");
  // e.g. "p1", "1" → "p1"
  if (/^\d$/.test(clean)) return `p${clean}`;
  if (/^p\d$/.test(clean)) return clean;
  return clean;
}

// ────────────────────────────────────────────────────────────
// Session resolver
// Students type "may", "june", "mj", "s", "nov", "on", "w"
// ────────────────────────────────────────────────────────────

export function resolveSession(input: string): "s" | "w" | "m" | null {
  const s = input.toLowerCase().trim();
  if (["s", "mj", "may", "june", "may/june", "summer"].includes(s)) return "s";
  if (["w", "on", "oct", "nov", "oct/nov", "winter"].includes(s)) return "w";
  if (["m", "fm", "feb", "mar", "march", "february/march", "spring"].includes(s)) return "m";
  return null;
}

// ────────────────────────────────────────────────────────────
// CAIE paper URL builder
//
// CAIE papers follow this URL pattern on papers.gceguide.xyz:
// https://papers.gceguide.xyz/A%20Levels/{subjectCode}/
//   {year}/{subjectCode}_{session}{year}_{paperCode}.pdf
//
// e.g. 9709_s23_qp_12.pdf for May/June 2023, variant 12
// e.g. 9709_s23_ms_12.pdf for the mark scheme
// ────────────────────────────────────────────────────────────

const BASE = "https://papers.gceguide.xyz/A%20Levels";

export function buildPaperUrl(
  subjectCode: string,
  session: string,  // "s" | "w" | "m"
  year: string,     // "2023" → "23"
  paperNum: string, // "1" (from "p1")
  variant: string   // "2" (from variant 12)
): { paperUrl: string; msUrl: string; erUrl: string } {
  const yr      = year.slice(-2); // "2023" → "23"
  const paperN  = paperNum.replace("p", ""); // "p1" → "1"
  const varN    = variant.length === 2 ? variant : `${paperN}${variant}`; // "12" or build from p+v

  const prefix  = `${subjectCode}_${session}${yr}`;
  const suffix  = `${paperN}${varN.slice(-1)}`; // last digit is variant within paper

  const qpFile  = `${prefix}_qp_${varN}.pdf`;
  const msFile  = `${prefix}_ms_${varN}.pdf`;
  const erFile  = `${prefix}_er.pdf`;

  const dir = `${BASE}/${subjectCode}/${year.slice(0, 4)}`;

  return {
    paperUrl: `${dir}/${qpFile}`,
    msUrl:    `${dir}/${msFile}`,
    erUrl:    `${dir}/${erFile}`,
  };
}

// ────────────────────────────────────────────────────────────
// Levenshtein distance for typo tolerance
// Used to suggest corrections for mistyped subjects
// ────────────────────────────────────────────────────────────

export function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }

  return dp[m][n];
}

// Find the closest subject match for a typo'd input
export function fuzzySubject(input: string): { code: string; name: string } | null {
  const key = input.toLowerCase().trim();
  let best: { code: string; name: string } | null = null;
  let bestDist = Infinity;

  for (const alias of Object.keys(SUBJECT_MAP)) {
    const dist = levenshtein(key, alias);
    if (dist < bestDist && dist <= 3) { // threshold: tolerate up to 3 typos
      bestDist = dist;
      best = SUBJECT_MAP[alias];
    }
  }

  return best;
}
