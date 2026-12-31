// opacity keyframes for something that shows during the given [from, to] spans of a loop.
// pictures fade into each other, text fades out before the next one comes in
export const fadeKeyframes = (spans, total, gap, { overlap = true } = {}) => {
  const wait = overlap ? 0 : gap / 2;
  // shifted copies take care of the fade from the end back to the start
  const edges = [-total, 0, total].flatMap((shift) =>
    spans.map(([from, to]) => [from - gap + wait, from, to - gap, to - wait].map((t) => t + shift))
  );
  const opacityAt = (t) =>
    Math.max(
      0,
      ...edges.map(([start, shown, leaving, gone]) => {
        if (t <= start || t >= gone) return 0;
        if (t < shown) return (t - start) / (shown - start);
        return t <= leaving ? 1 : (gone - t) / (gone - leaving);
      })
    );
  const times = [...new Set([0, ...edges.flat().filter((t) => t > 0 && t < total), total])].sort((a, b) => a - b);
  return times.map((t) => ({ offset: t / total, opacity: opacityAt(t) }));
};

// when each frame is on screen, frames that stay for a few slots in a row are one span
export const frameSpans = (slots, frame) => {
  const spans = [];
  let time = 0;
  for (const slot of slots) {
    const end = time + slot.seconds;
    if (slot.frame === frame) {
      if (spans.length && spans.at(-1)[1] === time) spans.at(-1)[1] = end;
      else spans.push([time, end]);
    }
    time = end;
  }
  // still there when the loop starts over
  if (spans.length > 1 && spans[0][0] === 0 && spans.at(-1)[1] === time) {
    const [, end] = spans.shift();
    spans.at(-1)[1] = time + end;
  }
  return spans;
};
