import { useEffect, useState } from "react";
import styled from "styled-components";
import { api } from "./api";
import { Card, CardTitle, Muted } from "./ui";
import { ratingLabel } from "./levels";

const shortDate = (iso) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export const WorkoutHistory = ({ workoutId }) => {
  const [sessions, setSessions] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/api/v1/sessions?workoutId=${workoutId}&size=20`)
      .then((page) => !cancelled && setSessions(page.content))
      .catch(() => !cancelled && setSessions([]));
    return () => {
      cancelled = true;
    };
  }, [workoutId]);

  if (!sessions?.length) return null;

  return (
    <Card>
      <CardTitle>Your history</CardTitle>
      <List>
        {sessions.map((s) => (
          <li key={s.id}>
            <span>{shortDate(s.completedAt)}</span>
            <span>Level {s.level ?? 1}</span>
            <Rating $value={s.rating}>
              {ratingLabel(s.rating) ?? "Not rated"}
              {s.endedEarly && <Muted as="small"> · ended early</Muted>}
            </Rating>
          </li>
        ))}
      </List>
    </Card>
  );
};

const List = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;

  li {
    display: grid;
    grid-template-columns: 4.5em 4.5em 1fr;
    gap: 12px;
    padding: 8px 0;
    border-bottom: 1px solid var(--border);
  }

  li:last-child {
    border-bottom: none;
  }
`;

const Rating = styled.span`
  text-align: right;
  color: ${(p) => (p.$value == null ? "var(--muted)" : "var(--text)")};
`;
