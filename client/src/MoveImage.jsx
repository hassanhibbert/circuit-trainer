import { useEffect, useRef } from "react";
import styled from "styled-components";
import { fadeKeyframes, frameSpans } from "./fade";

const MAX_FADE = 0.2;

const useLoop = (keyframes, seconds) => {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const animation = ref.current.animate?.(keyframes, { duration: seconds * 1000, iterations: Infinity });
    return () => animation?.cancel();
    // the keyframes only change with the move, and that remounts this
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { ref, style: { opacity: keyframes[0].opacity } };
};

const fadeTime = (move) => Math.min(MAX_FADE, ...move.slots.map((slot) => slot.seconds * 0.4));

// the file has every position side by side, so slide it to the one we want
const Picture = ({ frame, small }) => (
  <Strip
    src={small ? frame.small : frame.src}
    alt=""
    style={{ width: `${frame.count * 100}%`, left: `${frame.index * -100}%` }}
  />
);

const AnimatedFrame = ({ move, index, small }) => {
  const frame = move.frames[index];
  const loop = useLoop(fadeKeyframes(frameSpans(move.slots, index), move.seconds, fadeTime(move)), move.seconds);
  return (
    <Layer {...loop} $mirror={frame.mirror}>
      <Picture frame={frame} small={small} />
    </Layer>
  );
};

const AnimatedLine = ({ move, caption }) => {
  const loop = useLoop(
    fadeKeyframes([[caption.from, caption.to]], move.seconds, fadeTime(move), { overlap: false }),
    move.seconds
  );
  return <Line {...loop}>{caption.text}</Line>;
};

export const MoveFrame = ({ frame }) => (
  <Box aria-hidden="true">
    <Layer $mirror={frame.mirror}>
      <Picture frame={frame} small />
    </Layer>
  </Box>
);

export const MoveImage = ({ move, label, small }) => (
  <Box {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
    {move.frames.map((frame, i) => (
      <AnimatedFrame key={`${move.id}-${i}`} move={move} index={i} small={small} />
    ))}
  </Box>
);

// changes together with the picture
export const MoveCaption = ({ move }) => (
  <Caption>
    {move.captions.map((caption, i) =>
      move.captions.length > 1 ? (
        <AnimatedLine key={`${move.id}-${i}`} move={move} caption={caption} />
      ) : (
        <Line key={`${move.id}-${i}`}>{caption.text}</Line>
      )
    )}
  </Caption>
);

const Box = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  isolation: isolate;
`;

// plus-lighter adds the two pictures up, so the body stays solid while they fade
const Layer = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
  mix-blend-mode: plus-lighter;
  transform: ${(p) => (p.$mirror ? "scaleX(-1)" : "none")};
`;

const Strip = styled.img`
  position: absolute;
  top: 0;
  height: 100%;
  max-width: none;
`;

const Caption = styled.p`
  display: grid;
  text-align: center;
  font-weight: 600;
  line-height: 1.3;
`;

const Line = styled.span`
  grid-area: 1 / 1;
`;
