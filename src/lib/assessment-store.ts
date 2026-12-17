/**
 * Assessment Store — localStorage CRUD for TOI candidate assessments.
 */

export interface Assessment {
  toi: string;
  clearDip: "yes" | "maybe" | "no" | "cant-tell";
  symmetric: "yes" | "somewhat" | "no" | "cant-tell";
  confidence: "very" | "somewhat" | "not-very" | "not-at-all";
  notes: string;
  timestamp: number;
  score: number; // 0-100 computed confidence score
}

const STORAGE_KEY = "exo-discovery-assessments";

function readAll(): Record<string, Assessment> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeAll(data: Record<string, Assessment>) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/** Get all assessments */
export function getAllAssessments(): Record<string, Assessment> {
  return readAll();
}

/** Get assessment for a specific TOI */
export function getAssessment(toi: string): Assessment | null {
  const all = readAll();
  return all[toi] ?? null;
}

/** Save an assessment */
export function saveAssessment(assessment: Assessment): void {
  const all = readAll();
  all[assessment.toi] = assessment;
  writeAll(all);
}

/** Delete an assessment */
export function deleteAssessment(toi: string): void {
  const all = readAll();
  delete all[toi];
  writeAll(all);
}

/** Get count of assessed TOIs */
export function getAssessmentCount(): number {
  return Object.keys(readAll()).length;
}

/** Get set of assessed TOI IDs */
export function getAssessedTOIs(): Set<string> {
  return new Set(Object.keys(readAll()));
}

/** Compute confidence score from assessment answers (0-100) */
export function computeScore(
  clearDip: Assessment["clearDip"],
  symmetric: Assessment["symmetric"],
  confidence: Assessment["confidence"]
): number {
  let score = 0;

  // Clear dip question (0-40 points)
  switch (clearDip) {
    case "yes": score += 40; break;
    case "maybe": score += 20; break;
    case "no": score += 0; break;
    case "cant-tell": score += 10; break;
  }

  // Symmetric shape (0-30 points)
  switch (symmetric) {
    case "yes": score += 30; break;
    case "somewhat": score += 15; break;
    case "no": score += 0; break;
    case "cant-tell": score += 8; break;
  }

  // Confidence (0-30 points)
  switch (confidence) {
    case "very": score += 30; break;
    case "somewhat": score += 20; break;
    case "not-very": score += 5; break;
    case "not-at-all": score += 0; break;
  }

  return score;
}

/** Get assessment summary stats */
export function getAssessmentSummary() {
  const all = readAll();
  const assessments = Object.values(all);
  const total = assessments.length;

  if (total === 0) {
    return { total: 0, likely: 0, unlikely: 0, uncertain: 0, topRated: [], mostEarthLike: null };
  }

  const likely = assessments.filter((a) => a.score >= 70).length;
  const unlikely = assessments.filter((a) => a.score < 30).length;
  const uncertain = total - likely - unlikely;

  const topRated = [...assessments]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  const mostEarthLike = topRated[0] ?? null;

  return { total, likely, unlikely, uncertain, topRated, mostEarthLike };
}
