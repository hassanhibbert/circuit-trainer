import styled from "styled-components";
import { Button, Card, Muted, Page, SectionTitle } from "./ui";
import { BackIcon } from "./icons";
import { MoveCaption, MoveFrame, MoveImage } from "./MoveImage";

const sentence = (words) => {
  const text = words.join(", ");
  return text[0].toUpperCase() + text.slice(1);
};

export const HowTo = ({ title, details, move, backLabel, onBack }) => (
  <Page>
    <TopBar>
      <Button $variant="ghost" $size="sm" onClick={onBack}>
        <BackIcon size={16} /> <BackLabel>{backLabel}</BackLabel>
      </Button>
    </TopBar>

    <Title>{title}</Title>
    {details && <Muted>{details}</Muted>}

    {move.options.length === 1 ? (
      <Instructions move={move} title={title} />
    ) : (
      move.options.map((option, i) => (
        <Option key={option.id} aria-label={option.title}>
          <SectionTitle>{`Option ${i + 1}`}</SectionTitle>
          <OptionName>{option.title}</OptionName>
          <Instructions move={option} title={option.title} />
        </Option>
      ))
    )}
  </Page>
);

const Instructions = ({ move, title }) => (
  <>
    <Card>
      <MoveImage move={move} label={`How to do ${title}`} />
      <MoveCaption move={move} />
    </Card>

    <Facts>
      <div>
        <dt>Works</dt>
        <dd>{sentence(move.muscles)}</dd>
      </div>
      {move.equipment && (
        <div>
          <dt>You need</dt>
          <dd>{move.equipment}</dd>
        </div>
      )}
    </Facts>

    <SectionTitle as="h3">Step by step</SectionTitle>
    <Steps>
      {move.steps.map((step, i) => (
        <li key={i}>
          <Thumb>
            <MoveFrame frame={step.frame} />
          </Thumb>
          <div>
            <StepNumber aria-hidden="true">{i + 1}</StepNumber>
            <strong>{step.text}</strong>
          </div>
        </li>
      ))}
    </Steps>
  </>
);

const TopBar = styled.div`
  padding: calc(12px + env(safe-area-inset-top)) 0 4px;
`;

const BackLabel = styled.span`
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Title = styled.h1`
  font-size: 1.7rem;
  font-weight: 800;
  line-height: 1.2;
  margin-top: 12px;
`;

const Option = styled.section`
  & + & {
    border-top: 1px solid var(--border);
  }
`;

const OptionName = styled.h2`
  font-size: 1.35rem;
  font-weight: 800;
  line-height: 1.2;
`;

const Facts = styled.dl`
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin: 16px 4px 0;

  dt {
    color: var(--muted);
    font-size: 0.9rem;
  }

  dd {
    margin: 0;
    font-weight: 700;
  }
`;

const Steps = styled.ol`
  display: flex;
  flex-direction: column;
  gap: 10px;
  list-style: none;
  margin: 0 0 32px;
  padding: 0;

  li {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 8px 14px 8px 8px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
  }
`;

export const Thumb = styled.div`
  flex: none;
  width: ${(p) => p.$width ?? 140}px;
  border-radius: var(--radius-sm);
  background: #232326;
  overflow: hidden;
`;

const StepNumber = styled.div`
  font-family: "Oswald", sans-serif;
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.1;
  color: var(--accent);
`;
