export const RATINGS = [
  { value: 1, label: "Too easy" },
  { value: 2, label: "Easy" },
  { value: 3, label: "Just right" },
  { value: 4, label: "Hard" },
  { value: 5, label: "Too hard" },
];

export const ratingLabel = (value) => RATINGS.find((r) => r.value === value)?.label ?? null;

export const findLevel = (raw, level) => raw.levels?.find((l) => l.level === level) ?? null;

// the API workout with one level's changes applied, same shape so toProgram can take it
export const applyLevel = (raw, level) => {
  const changes = findLevel(raw, level)?.overrides ?? [];
  if (!changes.length) return raw;
  const sections = raw.sections.map((s) => ({ ...s, exercises: s.exercises.map((e) => ({ ...e })) }));
  for (const change of changes) {
    const section = sections[change.section];
    if (!section) continue;
    if (change.exercise == null) {
      section.rounds = change.rounds;
      continue;
    }
    const exercise = section.exercises[change.exercise];
    if (!exercise) continue;
    for (const field of ["durationSeconds", "targetReps", "restSeconds", "weightLb"]) {
      if (change[field] != null) exercise[field] = change[field];
    }
    // the plan text still says the old numbers otherwise
    if (change.targetReps != null && exercise.reps) exercise.reps = `${change.targetReps} reps`;
    if (change.weightLb != null && exercise.modifier) {
      exercise.modifier = exercise.modifier.replace(/\d+(\.\d+)?\s*lb/i, `${change.weightLb} lb`);
    }
  }
  return { ...raw, sections };
};

export const minutesLabel = (seconds) => `${Math.round(seconds / 60)} min`;
