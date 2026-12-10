// The one place that decides how "studied" a place is and how it looks.
// To add learning levels later, extend LearningLevel and these two maps.

export type LearningLevel = "unstudied" | "studied";

export function getLearningLevel(entryCount: number): LearningLevel {
  return entryCount > 0 ? "studied" : "unstudied";
}

// Tailwind classes for each level's fill (normal and hover).
export const LEVEL_FILL: Record<LearningLevel, string> = {
  unstudied: "fill-slate-300 hover:fill-slate-400",
  studied: "fill-blue-500 hover:fill-blue-600",
};

export const LEVEL_LABEL: Record<LearningLevel, string> = {
  unstudied: "Not studied yet",
  studied: "Studied",
};
