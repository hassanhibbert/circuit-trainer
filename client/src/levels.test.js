import { describe, expect, it } from "vitest";
import { applyLevel, ratingLabel } from "./levels";
import { toProgram } from "./useWorkouts";
import { stepsOf } from "./workoutInfo";
import { manualWorkout, timedWorkout } from "./test/fixtures";

const withLevels = (workout, levels) => ({ ...workout, levelsGenerated: true, levels });

describe("applyLevel", () => {
  it("leaves level 1 and unknown levels alone", () => {
    const workout = withLevels(timedWorkout, [{ level: 1, label: "Start", estimatedSeconds: 180, overrides: [] }]);

    expect(applyLevel(workout, 1)).toBe(workout);
    expect(applyLevel(workout, 4)).toBe(workout);
  });

  it("sets rounds on a section and values on an exercise", () => {
    const workout = withLevels(timedWorkout, [
      { level: 2, overrides: [{ section: 0, rounds: 2 }, { section: 1, exercise: 0, durationSeconds: 70 }] },
    ]);

    const program = toProgram(applyLevel(workout, 2));

    expect(stepsOf(program).map((s) => s.durationSeconds)).toEqual([90, 30, 90, 30, 70]);
    expect(timedWorkout.sections[1].exercises[0].durationSeconds).toBe(60);
  });

  it("updates the reps and weight text that the timer shows", () => {
    const heavy = { ...manualWorkout.sections[0].exercises[0], modifier: "35 lb kettlebell", weightLb: 35 };
    const workout = withLevels({ ...manualWorkout, sections: [{ ...manualWorkout.sections[0], exercises: [heavy] }] }, [
      { level: 3, overrides: [{ section: 0, exercise: 0, targetReps: 17, weightLb: 50 }] },
    ]);

    const swing = toProgram(applyLevel(workout, 3)).exercises[0];

    expect(swing).toMatchObject({ targetReps: 17, reps: "17 reps", weightLb: 50, modifier: "50 lb kettlebell" });
  });

  it("ignores changes that point past the end", () => {
    const workout = withLevels(timedWorkout, [{ level: 2, overrides: [{ section: 5, rounds: 3 }, { section: 0, exercise: 9, durationSeconds: 5 }] }]);

    expect(stepsOf(toProgram(applyLevel(workout, 2)))).toHaveLength(3);
  });
});

describe("ratingLabel", () => {
  it("names each rating and leaves skipped ones empty", () => {
    expect(ratingLabel(1)).toBe("Too easy");
    expect(ratingLabel(5)).toBe("Too hard");
    expect(ratingLabel(null)).toBeNull();
  });
});
