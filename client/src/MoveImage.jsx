import styled, { css, keyframes } from "styled-components";

const SECONDS_PER_FRAME = 1.4;

// each frame shows for its share of the loop, then fades into the next one
const fade = (count, overlap) => {
  const share = 100 / count;
  const gap = 14 / count;
  return keyframes`
    0%, ${share - gap}% { opacity: 1; }
    ${share - (overlap ? 0 : gap / 2)}%, ${100 - (overlap ? gap : gap / 2)}% { opacity: 0; }
    100% { opacity: 1; }
  `;
};

const animation = ({ $index, $count, $overlap }) =>
  $count > 1 &&
  css`
    opacity: ${$index === 0 ? 1 : 0};

    @media (prefers-reduced-motion: no-preference) {
      animation: ${fade($count, $overlap)} ${$count * SECONDS_PER_FRAME}s linear ${($index - $count) * SECONDS_PER_FRAME}s infinite;
    }
  `;

// the file has every position side by side, so slide it to the one we want
const Picture = ({ frame }) => (
  <Strip src={frame.src} alt="" loading="lazy" style={{ width: `${frame.count * 100}%`, left: `${frame.index * -100}%` }} />
);

export const MoveFrame = ({ frame, mirror }) => (
  <Box $mirror={mirror} aria-hidden="true">
    <Layer>
      <Picture frame={frame} />
    </Layer>
  </Box>
);

export const MoveImage = ({ move, label }) => (
  <Box $mirror={move.mirror} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
    {move.frames.map((frame, i) => (
      <Layer key={i} $index={i} $count={move.frames.length} $overlap>
        <Picture frame={frame} />
      </Layer>
    ))}
  </Box>
);

// changes together with the picture
export const MoveCaption = ({ move }) => (
  <Caption>
    {move.frames.map((frame, i) => (
      <Line key={i} $index={i} $count={move.frames.length}>
        {frame.text}
      </Line>
    ))}
  </Caption>
);

const Box = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  transform: ${(p) => (p.$mirror ? "scaleX(-1)" : "none")};
`;

const Layer = styled.div`
  position: absolute;
  inset: 0;
  overflow: hidden;
  ${animation}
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
  ${animation}
`;
