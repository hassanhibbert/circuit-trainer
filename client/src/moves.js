import MOVES from "./moves.json";

const images = import.meta.glob("./assets/moves/**/*.webp", { eager: true, query: "?url&no-inline", import: "default" });

const SECONDS_PER_FRAME = 1.4;
// "squats or lunges" plays each one for about this long before the next
const SECONDS_PER_OPTION = 4;

// "Push-Ups" and "push up" should be the same thing
const simplify = (text) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&|\+/g, " and ")
    .replace(/[^a-z]+/g, " ")
    .trim()
    .replace(/s\b/g, "");

const byName = new Map(MOVES.flatMap((move) => move.names.map((name) => [simplify(name), move])));

const isAlternative = (modifier) => /^or\s/i.test(modifier?.trim() ?? "");

const find = (title, modifier) => {
  // with the part in brackets first, "(Reverse)" is a different move but "(Left)" isn't
  const names = [title, title.replace(/\(.*?\)/g, "")].map(simplify);
  // "Romanian deadlift" with a kettlebell looks different than with dumbbells
  const held = isAlternative(modifier) ? [] : ["kettlebell", "goblet"].filter((word) => modifier?.toLowerCase().includes(word));
  return names
    .flatMap((name) => [...held.map((word) => `${word} ${name}`), name])
    .map((name) => byName.get(name))
    .find(Boolean);
};

const isMirrored = (move, step) => {
  const label = [step.title, step.setLabel, step.modifier].join(" ").toLowerCase();
  const other = move.side === "left" ? "right" : "left";
  return Boolean(move.side) && new RegExp(`\\b${other}\\b`).test(label);
};

const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

// what to draw and when: slots are the pictures in playing order, captions change along with them
const toClip = (move, title, mirror) => {
  const steps = move.steps.map((step, i) => (typeof step === "string" ? { text: step, at: i, shows: i } : step));
  const count = move.frames ?? steps.length;
  const file = `${move.image ?? move.id}.webp`;
  const frames = Array.from({ length: count }, (_, index) => ({
    src: images[`./assets/moves/${file}`],
    small: images[`./assets/moves/small/${file}`],
    index,
    count,
    mirror,
  }));
  const pace = move.pace ?? SECONDS_PER_FRAME;
  const slots = (move.order ?? frames.map((_, i) => i)).map((frame) => ({ frame, seconds: pace }));
  return {
    id: move.id,
    title,
    muscles: move.muscles,
    equipment: move.equipment,
    side: move.side,
    mirror,
    frames,
    slots,
    seconds: slots.length * pace,
    captions: steps.map(({ text, at }, i) => ({ text, from: at * pace, to: (steps[i + 1]?.at ?? slots.length) * pace })),
    steps: steps.map(({ text, shows }) => ({ text, frame: frames[shows] })),
  };
};

const playInTurn = (options) => {
  const all = { id: options.map((o) => o.id).join("+"), frames: [], slots: [], captions: [], seconds: 0, options };
  for (const option of options) {
    const times = Math.max(1, Math.round(SECONDS_PER_OPTION / option.seconds));
    const first = all.frames.length;
    const from = all.seconds;
    all.frames.push(...option.frames);
    for (let i = 0; i < times; i++) {
      all.slots.push(...option.slots.map((slot) => ({ ...slot, frame: slot.frame + first })));
    }
    all.seconds += option.seconds * times;
    all.captions.push({ text: option.title, from, to: all.seconds });
  }
  return all;
};

// null when there's no picture for it, like Rest or a custom exercise
export const getMove = (step) => {
  if (!step?.title) return null;
  const { title, modifier } = step;

  const parts = find(title, modifier) ? [title] : title.split(/,| or /i);
  if (isAlternative(modifier)) parts.push(...modifier.trim().slice(3).split(/,| or /i));

  const options = [];
  for (const part of parts.map((p) => p.trim()).filter(Boolean)) {
    const move = find(part, modifier);
    if (move && !options.some((o) => o.id === move.id)) {
      options.push(toClip(move, capitalize(part), isMirrored(move, step)));
    }
  }
  if (options.length === 0) return null;
  return options.length === 1 ? { ...options[0], options } : playInTurn(options);
};
