import MOVES from "./moves.json";

const images = import.meta.glob("./assets/moves/*.webp", { eager: true, query: "?url", import: "default" });

// "Push-Ups" and "push up" should be the same thing
const simplify = (text) =>
  text
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/['’]/g, "")
    .replace(/&|\+/g, " and ")
    .replace(/[^a-z]+/g, " ")
    .trim()
    .replace(/s\b/g, "");

const byName = new Map(MOVES.flatMap((move) => move.names.map((name) => [simplify(name), move])));

const find = (title, modifier) => {
  const name = simplify(title);
  // "Romanian deadlift" with a kettlebell looks different than with dumbbells
  const held = ["kettlebell", "goblet"].filter((word) => modifier?.toLowerCase().includes(word));
  return [...held.map((word) => `${word} ${name}`), name].map((n) => byName.get(n)).find(Boolean) ?? null;
};

const framesOf = (move) =>
  move.steps.map((text, index) => ({ text, index, count: move.steps.length, src: images[`./assets/moves/${move.id}.webp`] }));

const mirrored = (move, step) => {
  const label = [step.title, step.setLabel, step.modifier].join(" ").toLowerCase();
  const other = move.side === "left" ? "right" : "left";
  return Boolean(move.side) && new RegExp(`\\b${other}\\b`).test(label);
};

// null when there's no picture for it, like Rest or a custom exercise
export const getMove = (step) => {
  if (!step?.title) return null;
  const whole = find(step.title, step.modifier);
  if (whole) return { ...whole, frames: framesOf(whole), mirror: mirrored(whole, step) };

  const options = step.title.split(/,| or /i).filter((part) => part.trim());
  const found = options.map((part) => find(part, step.modifier)).filter(Boolean);
  if (found.length === 0) return null;

  // "Reverse lunge, mountain climbers or glute bridge" is a rotation, so show one picture of each
  if (step.title.includes(",") && found.length > 1) {
    return {
      id: found.map((move) => move.id).join("+"),
      frames: found.map((move) => {
        const name = move.names[0];
        return { ...framesOf(move).at(-1), text: name[0].toUpperCase() + name.slice(1) };
      }),
      muscles: [...new Set(found.flatMap((move) => move.muscles))],
      mirror: false,
      rotation: true,
    };
  }
  return { ...found[0], frames: framesOf(found[0]), mirror: mirrored(found[0], step) };
};
