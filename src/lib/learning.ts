// The one place that decides how "studied" a place is and how it looks.
// To add learning levels later, extend LearningLevel and the maps below.

export type LearningLevel = "unstudied" | "studied";

export function getLearningLevel(entryCount: number): LearningLevel {
  return entryCount > 0 ? "studied" : "unstudied";
}

// Map shape fills (normal and hover).
export const LEVEL_FILL: Record<LearningLevel, string> = {
  unstudied: "fill-slate-300 hover:fill-slate-400",
  studied: "fill-blue-500 hover:fill-blue-600",
};

// Small color swatches for the legend and panel.
export const LEVEL_SWATCH: Record<LearningLevel, string> = {
  unstudied: "bg-slate-300",
  studied: "bg-blue-500",
};

export const LEVEL_LABEL: Record<LearningLevel, string> = {
  unstudied: "Not studied yet",
  studied: "Studied",
};
