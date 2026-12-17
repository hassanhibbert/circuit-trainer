import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "./api";

export const useProgress = () => {
  const [progress, setProgress] = useState(null);

  const refresh = useCallback(async () => {
    try {
      setProgress(await api.get("/api/v1/workouts/progress"));
    } catch {
      // suggestions are optional
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const byWorkoutId = useMemo(() => new Map((progress ?? []).map((p) => [p.workoutId, p])), [progress]);

  const getProgressFor = useCallback((program) => byWorkoutId.get(program.id) ?? null, [byWorkoutId]);

  return { refresh, getProgressFor };
};
