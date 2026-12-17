import { useState } from "react";
import styled from "styled-components";
import { Button, Card, CardTitle, Label, Muted, TextArea } from "./ui";
import { RATINGS } from "./levels";

// one tap on a rating saves, no confirm step
export const RatingScreen = ({ initialEndedEarly, busy, onSubmit }) => {
  const [endedEarly, setEndedEarly] = useState(initialEndedEarly);
  const [notes, setNotes] = useState("");

  const submit = (rating) => onSubmit({ rating, endedEarly, notes: notes.trim() || null });

  return (
    <Card>
      <CardTitle>How did that feel?</CardTitle>
      <Choices>
        {RATINGS.map((r) => (
          <Choice key={r.value} type="button" disabled={busy} onClick={() => submit(r.value)} $level={r.value}>
            <strong>{r.value}</strong>
            <span>{r.label}</span>
          </Choice>
        ))}
      </Choices>
      <Toggle>
        <input type="checkbox" checked={endedEarly} onChange={(e) => setEndedEarly(e.target.checked)} />
        Ended early
      </Toggle>
      <Label>
        Note (optional)
        <TextArea
          rows={2}
          maxLength={2000}
          value={notes}
          placeholder="e.g. left wrist sore"
          onChange={(e) => setNotes(e.target.value)}
          style={{ minHeight: 0 }}
        />
      </Label>
      <Button type="button" $variant="ghost" $block disabled={busy} onClick={() => submit(null)} style={{ marginTop: 12 }}>
        Skip
      </Button>
    </Card>
  );
};

export const NextTime = ({ progress, demo, queued }) => {
  if (demo) return <Muted>Ratings aren&apos;t saved in the demo.</Muted>;
  if (queued) return <Muted>Your next suggestion updates once this workout syncs.</Muted>;
  if (!progress) return null;
  return (
    <Suggestion>
      <strong>
        {progress.readyForNewWorkout
          ? "Ready for a new workout"
          : `Next time: Level ${progress.suggestedLevel}${progress.suggestedLabel ? ` (${progress.suggestedLabel.toLowerCase()})` : ""}`}
      </strong>
      <Muted as="span">{progress.reason}</Muted>
    </Suggestion>
  );
};

const Choices = styled.div`
  display: grid;
  gap: 8px;
`;

// green for easy through red for too hard
const tints = ["#3fb37f", "#7cc06a", "var(--accent)", "#e0a84f", "#e07a6b"];

const Choice = styled.button`
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 60px;
  padding: 0 18px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  font-size: 1.1rem;
  text-align: left;

  strong {
    font-size: 1.5rem;
    width: 1.2em;
    color: ${(p) => tints[p.$level - 1]};
  }

  &:active:not(:disabled) {
    transform: scale(0.98);
    border-color: ${(p) => tints[p.$level - 1]};
  }

  &:disabled {
    opacity: 0.5;
  }
`;

const Toggle = styled.label`
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 16px 0 12px;
  font-weight: 600;

  input {
    width: 22px;
    height: 22px;
    accent-color: var(--accent);
  }
`;

const Suggestion = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 16px;
  margin-top: 16px;
  border-radius: var(--radius);
  border: 1px solid rgba(0, 183, 172, 0.45);
  background: var(--accent-soft);
`;
