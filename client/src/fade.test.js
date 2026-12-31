import { describe, expect, it } from "vitest";
import { fadeKeyframes, frameSpans } from "./fade";

const slots = (...frames) => frames.map((frame) => ({ frame, seconds: 1 }));

const at = (keyframes, offset) => {
  const next = keyframes.findIndex((k) => k.offset >= offset);
  const [a, b] = [keyframes[Math.max(0, next - 1)], keyframes[next]];
  if (a === b) return a.opacity;
  return a.opacity + ((b.opacity - a.opacity) * (offset - a.offset)) / (b.offset - a.offset);
};

describe("frameSpans", () => {
  it("joins slots in a row, also over the end of the loop", () => {
    expect(frameSpans(slots(0, 1, 1, 0, 2), 1)).toEqual([[1, 3]]);
    expect(frameSpans(slots(0, 1, 0, 2), 0)).toEqual([[0, 1], [2, 3]]);
    expect(frameSpans(slots(0, 1, 0), 0)).toEqual([[2, 4]]);
  });
});

describe("fadeKeyframes", () => {
  it("always adds up to one full picture", () => {
    const order = slots(0, 0, 1, 2, 3, 3, 2, 1);
    const layers = [0, 1, 2, 3].map((f) => fadeKeyframes(frameSpans(order, f), 8, 0.4));
    for (let t = 0; t <= 100; t++) {
      expect(layers.reduce((sum, k) => sum + at(k, t / 100), 0)).toBeCloseTo(1);
    }
  });

  it("never shows two lines of text at once", () => {
    const lines = [[0, 3], [3, 8]].map((span) => fadeKeyframes([span], 8, 0.4, { overlap: false }));
    for (let t = 0; t <= 200; t++) {
      expect(Math.min(...lines.map((k) => at(k, t / 200)))).toBeCloseTo(0);
    }
  });

  it("stays put when there's only one frame", () => {
    expect(fadeKeyframes([[0, 2]], 2, 0.2).every((k) => k.opacity === 1)).toBe(true);
  });
});
