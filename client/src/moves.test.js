import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getMove } from "./moves";
import MOVES from "./moves.json";

const FOLDERS = ["../server/scripts/builtin-workouts", "../scripts/workouts"];

const workouts = FOLDERS.flatMap((dir) =>
  readdirSync(dir).map((file) => JSON.parse(readFileSync(`${dir}/${file}`, "utf8")))
);
const stepsIn = (workout) =>
  [...(workout.exercises ?? []), ...(workout.sections ?? []).flatMap((s) => s.units ?? s.exercises)];

describe("getMove", () => {
  it("has a picture for every exercise in the shipped workouts", () => {
    const steps = workouts.flatMap(stepsIn).filter((s) => !/^(rest|get ready)\b/i.test(s.title));
    const missing = steps.filter((s) => !getMove(s)).map((s) => s.title);

    expect(steps.length).toBeGreaterThan(100);
    expect([...new Set(missing)]).toEqual([]);
  });

  it("has an image and text for every position", () => {
    for (const { id, names } of MOVES) {
      const move = getMove({ title: names[0] });
      expect(move.id).toBe(id);
      expect(move.frames.every((f) => f.src && f.text)).toBe(true);
    }
  });

  it("uses the equipment in the modifier", () => {
    expect(getMove({ title: "Romanian deadlift", modifier: "50 lb kettlebell" }).id).toBe("kettlebell-rdl");
    expect(getMove({ title: "Dumbbell Romanian Deadlifts" }).id).toBe("dumbbell-rdl");
    expect(getMove({ title: "Reverse Lunge", modifier: "holding goblet position" }).id).toBe("goblet-lunge");
    expect(getMove({ title: "Bodyweight Squats", modifier: "or Goblet Squats" }).id).toBe("squat");
  });

  it("flips one-sided moves for the other side", () => {
    expect(getMove({ title: "Single-Arm Row", setLabel: "Set 1 of 3 — Left" }).mirror).toBe(false);
    expect(getMove({ title: "Single-Arm Row", setLabel: "Set 1 of 3 — Right" }).mirror).toBe(true);
    expect(getMove({ title: "Leg Swing (Right)" }).mirror).toBe(true);
    // lunges go by the front leg
    const lunge = { title: "Reverse Lunge", modifier: "holding goblet position" };
    expect(getMove({ ...lunge, setLabel: "Set 1 of 3 — Left" }).mirror).toBe(false);
    expect(getMove({ ...lunge, setLabel: "Set 1 of 3 — Right" }).mirror).toBe(true);
    expect(getMove({ title: "Push-Ups", setLabel: "Right" }).mirror).toBe(false);
  });

  it("shows one picture of each move in a rotation", () => {
    const move = getMove({ title: "Reverse lunge, mountain climbers or glute bridge" });
    expect(move.frames.map((f) => f.text)).toEqual(["Reverse lunges", "Mountain climbers", "Glute bridges"]);
  });

  it("knows a side for every exercise the workouts split into left and right", () => {
    const split = workouts.flatMap(stepsIn).filter((s) => /\b(left|right)\b/i.test([s.title, s.setLabel].join(" ")));
    expect(split.length).toBeGreaterThan(0);
    expect(split.filter((s) => !getMove(s).side).map((s) => s.title)).toEqual([]);
  });

  it("has nothing for rest or unknown exercises", () => {
    expect(getMove({ title: "Rest" })).toBeNull();
    expect(getMove({ title: "Barbell Back Squat" })).toBeNull();
    expect(getMove(undefined)).toBeNull();
  });
});
