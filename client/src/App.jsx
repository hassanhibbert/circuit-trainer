import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";
import { CircutTimer } from "./CircuitTimer";
import { ManualCircuitTimer } from "./ManualCircuitTimer";
import { useProgram } from "./useProgram";
import { useStopwatch } from "./useStopwatch";
import { useCue } from "./useCue";
import { useStats } from "./useStats";
import { toProgram, useWorkouts } from "./useWorkouts";
import { getMove } from "./moves";
import { useProgress } from "./useProgress";
import { applyLevel } from "./levels";
import { NextTime, RatingScreen } from "./RatingScreen";
import { api } from "./api";
import { useAuth } from "./AuthContext";
import { LoginScreen } from "./LoginScreen";
import { ImportBanner } from "./ImportBanner";
import { ProgressScreen } from "./ProgressScreen";
import { SetLogger } from "./SetLogger";
import { WorkoutEditor } from "./WorkoutEditor";
import { flushOutbox, recordSession } from "./sessionSync";
import { errorMessage } from "./api";
import { getCueDuration } from "./utils";
import { Button, Muted, Page } from "./ui";
import { Shell } from "./Shell";
import { WorkoutList } from "./WorkoutList";
import { WorkoutDetail } from "./WorkoutDetail";
import { CompleteScreen, WorkoutScreen } from "./WorkoutScreen";
import styled from "styled-components";
import { toast } from "react-toastify";
import { useWakeLock } from "./useWakeLock";

const SESSION_KEY = "circuit-trainer:session";

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // storage unavailable -- resume just won't be offered next time
  }
}

function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

const findSavedProgram = (programs, saved) =>
  programs?.find((p) => (saved.workoutId != null ? p.id === saved.workoutId : p.title === saved.workoutTitle));

function App() {
  const { user, logout } = useAuth();

  return (
    <>
      {user ? <TrainerApp key={user.username} username={user.username} readOnly={user.readOnly} onLogout={logout} /> : <LoginScreen />}
    </>
  );
}

function TrainerApp({ username, readOnly, onLogout }) {
  const [view, setView] = useState("workouts");
  const [editingProgram, setEditingProgram] = useState(null);
  const [baseProgram, setBaseProgram] = useState(null);
  const [level, setLevel] = useState(1);
  const [endPrompt, setEndPrompt] = useState(false);
  const [workoutStarted, setWorkoutStarted] = useState(false);
  const [phase, setPhase] = useState("exercise");
  // undefined | { rating, endedEarly } | { saving } | { session, queued, progress }
  const [completion, setCompletion] = useState(undefined);
  const [pendingResume, setPendingResume] = useState(readSession);

  const { workouts, error: workoutsError, reload: reloadWorkouts, save, copy, remove } = useWorkouts();
  const { stats, refresh: refreshStats, getStatsFor } = useStats();
  const { refresh: refreshProgress, getProgressFor } = useProgress();
  // the workout as it plays at the chosen level
  const selectedProgram = useMemo(
    () => (baseProgram ? toProgram(applyLevel(baseProgram.raw, level)) : null),
    [baseProgram, level]
  );
  const isManual = selectedProgram?.type === "manual";

  useEffect(() => {
    if (readOnly) return;
    flushOutbox(username).then((sent) => {
      if (sent > 0) {
        toast.success(`Synced ${sent} workout${sent === 1 ? "" : "s"} saved while offline.`, { toastId: "outbox-synced" });
        refreshStats();
      }
    });
  }, [username, readOnly, refreshStats]);

  const resumeProgram = pendingResume && workouts ? findSavedProgram(workouts, pendingResume) : null;
  useEffect(() => {
    if (pendingResume && workouts && !resumeProgram) {
      clearSession();
      setPendingResume(null);
    }
  }, [pendingResume, workouts, resumeProgram]);

  const steps = useMemo(() => {
    if (!selectedProgram) return undefined;
    if (isManual) return selectedProgram.exercises;
    return selectedProgram.sections
      .reduce((acc, section) => {
        return acc.concat(section.units.map((unit) => ({ sectionId: section.id, ...unit })));
      }, [])
      .flat();
  }, [selectedProgram, isManual]);

  const sectionMapping = useMemo(() => {
    if (!selectedProgram || isManual) return undefined;
    return selectedProgram.sections.reduce((acc, section) => {
      acc[section.id] = section.title;
      return acc;
    }, {});
  }, [selectedProgram, isManual]);

  const { next, last, program, position, reset, getNextWorkout } = useProgram(
    steps || [],
    pendingResume?.position ?? 0
  );

  const move = useMemo(() => getMove(program), [program]);

  // load the pictures up front so they're ready when an exercise starts
  useEffect(() => {
    if (!workoutStarted || !steps) return;
    const sources = steps.flatMap((step) => getMove(step)?.frames.map((frame) => frame.src) ?? []);
    for (const src of new Set(sources)) new Image().src = src;
  }, [workoutStarted, steps]);

  const { request, release } = useWakeLock();
  const { play } = useCue();

  const { elapsedSeconds: breakElapsedSeconds, reset: resetBreakStopwatch } = useStopwatch(phase === "break");
  const { elapsedSeconds: totalElapsedSeconds, reset: resetTotalStopwatch } = useStopwatch(
    workoutStarted && phase !== "end"
  );

  useEffect(() => {
    if (!selectedProgram || !workoutStarted || phase === "end") return;
    writeSession({ workoutId: selectedProgram.id, workoutTitle: selectedProgram.title, level, position, phase });
  }, [selectedProgram, workoutStarted, phase, position, level]);

  useEffect(() => {
    if (phase !== "break" || !program?.restSeconds) return;
    const remaining = program.restSeconds - breakElapsedSeconds;
    const cueDuration = getCueDuration(remaining);
    if (cueDuration) play(cueDuration);
  }, [phase, breakElapsedSeconds, program?.restSeconds, play]);

  // ask for a rating first, then save once with it, sets get added after
  const completeWorkout = useCallback(
    (endedEarly = false) => {
      release();
      clearSession();
      setPhase("end");
      setCompletion({ rating: true, endedEarly });
    },
    [release]
  );

  const handleRated = useCallback(
    ({ rating, endedEarly, notes }) => {
      if (readOnly) {
        setCompletion({ session: null, demo: true, endedEarly });
        return;
      }
      setCompletion({ saving: true, endedEarly });
      recordSession(username, {
        workoutId: selectedProgram.id,
        workoutTitle: selectedProgram.title,
        completedAt: new Date().toISOString(),
        totalSeconds: totalElapsedSeconds,
        notes,
        level,
        rating,
        endedEarly,
      })
        .then(async (session) => {
          let progress = null;
          if (session) {
            progress = await api.get(`/api/v1/workouts/${selectedProgram.id}/progress`).catch(() => null);
          }
          setCompletion({ session, queued: session === null, progress, endedEarly });
          refreshStats();
          refreshProgress();
        })
        .catch((err) => {
          toast.error(errorMessage(err));
          setCompletion({ session: null, queued: false, endedEarly });
        });
    },
    [readOnly, username, selectedProgram, totalElapsedSeconds, level, refreshStats, refreshProgress]
  );

  const handleWorkoutComplete = useCallback(() => {
    if (!last) {
      next();
    } else {
      completeWorkout();
    }
  }, [last, next, completeWorkout]);

  const handleStartWorkout = () => {
    request();
    setPhase("exercise");
    setWorkoutStarted(true);
  };

  const handleResetWorkout = useCallback(() => {
    release();
    clearSession();
    setWorkoutStarted(false);
    setPhase("exercise");
    reset();
    resetBreakStopwatch();
    resetTotalStopwatch();
  }, [release, reset, resetBreakStopwatch, resetTotalStopwatch]);

  const handleFinishExercise = useCallback(() => {
    if (last) {
      play();
      completeWorkout();
    } else {
      resetBreakStopwatch();
      setPhase("break");
    }
  }, [last, resetBreakStopwatch, play, completeWorkout]);

  const handleNextWorkout = useCallback(() => {
    next();
    setPhase("exercise");
  }, [next]);

  const handleReturnToList = useCallback(() => {
    release();
    clearSession();
    setWorkoutStarted(false);
    setPhase("exercise");
    setBaseProgram(null);
    setCompletion(undefined);
    reset();
    resetBreakStopwatch();
    resetTotalStopwatch();
    refreshStats();
  }, [release, reset, resetBreakStopwatch, resetTotalStopwatch, refreshStats]);

  const handleProgramClick = (program) => {
    const suggested = getProgressFor(program)?.suggestedLevel ?? 1;
    setLevel(program.levels.some((l) => l.level === suggested) ? suggested : 1);
    setBaseProgram(program);
  };

  const handleBackButton = () => {
    setBaseProgram(null);
  };

  const handleResume = useCallback(() => {
    if (!resumeProgram) return;
    setLevel(pendingResume.level ?? 1);
    setBaseProgram(resumeProgram);
    setWorkoutStarted(true);
    setPhase(pendingResume.phase);
    setPendingResume(null);
  }, [pendingResume, resumeProgram]);

  const handleDiscardResume = useCallback(() => {
    clearSession();
    setPendingResume(null);
  }, []);

  const handleCopy = async (program) => {
    try {
      const copied = await copy(program.id);
      toast.success(`Copied as "${copied.title}". You can edit it now.`);
      setEditingProgram(copied);
      setView("editor");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleDelete = async (program) => {
    if (!window.confirm(`Delete "${program.title}"? Your logged history for it is kept.`)) return;
    try {
      await remove(program.id);
      refreshStats();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleSaveWorkout = async (id, request) => {
    await save(id, request);
    setEditingProgram(null);
    setView("workouts");
  };

  const handleEndWorkout = () => setEndPrompt(true);

  const handleEndChoice = (choice) => {
    setEndPrompt(false);
    if (choice === "save") completeWorkout(true);
    if (choice === "discard") handleResetWorkout();
  };

  if (selectedProgram && workoutStarted && phase === "end") {
    return (
      <CompleteScreen title={selectedProgram.title} totalSeconds={totalElapsedSeconds} endedEarly={completion?.endedEarly}>
        {completion?.rating ? (
          <RatingScreen initialEndedEarly={completion.endedEarly} onSubmit={handleRated} />
        ) : completion?.saving ? (
          <Muted style={{ textAlign: "center", marginTop: 16 }}>Saving…</Muted>
        ) : (
          completion && (
            <>
              <NextTime progress={completion.progress} demo={completion.demo} queued={completion.queued} />
              <SetLogger
              program={selectedProgram}
              session={completion.session}
              queued={completion.queued}
              demo={completion.demo}
              onDone={handleReturnToList}
            />
            </>
          )
        )}
      </CompleteScreen>
    );
  }

  if (selectedProgram && workoutStarted) {
    const upcoming = getNextWorkout();
    return (
      <WorkoutScreen
        title={selectedProgram.title}
        sectionLines={isManual ? null : sectionMapping[program.sectionId]}
        position={position}
        total={steps.length}
        nextTitle={upcoming && [upcoming.title, upcoming.setLabel].filter(Boolean).join(" · ")}
        onEnd={handleEndWorkout}
      >
        {endPrompt && (
          <EndSheet role="dialog" aria-label="End workout">
            <EndCard>
              <strong>End this workout?</strong>
              <Muted>Save what you did and rate it, or throw it away.</Muted>
              <Button $variant="primary" $size="lg" $block onClick={() => handleEndChoice("save")}>
                Save and rate
              </Button>
              <Button $variant="danger" $block onClick={() => handleEndChoice("discard")}>
                Discard
              </Button>
              <Button $variant="ghost" $block onClick={() => handleEndChoice("keep")}>
                Keep going
              </Button>
            </EndCard>
          </EndSheet>
        )}
        {isManual ? (
          <ManualCircuitTimer
            key={position}
            phase={phase}
            title={program?.title}
            setLabel={program?.setLabel}
            reps={program?.reps}
            modifier={program?.modifier}
            restTargetSeconds={program?.restSeconds}
            breakElapsedSeconds={breakElapsedSeconds}
            isLastExercise={last}
            holdMinutes={program?.minutes}
            holdSeconds={program?.seconds}
            move={move}
            onFinishExercise={handleFinishExercise}
            onNextWorkout={handleNextWorkout}
          />
        ) : (
          <CircutTimer
            key={position}
            modifier={program?.modifier}
            title={program?.title}
            seconds={program?.seconds}
            minutes={program?.minutes}
            move={move}
            onComplete={handleWorkoutComplete}
          />
        )}
      </WorkoutScreen>
    );
  }

  if (selectedProgram) {
    return (
      <WorkoutDetail
        program={selectedProgram}
        levels={baseProgram.levels}
        level={level}
        progress={getProgressFor(baseProgram)}
        onLevelChange={setLevel}
        stats={getStatsFor(selectedProgram)}
        onBack={handleBackButton}
        onStart={handleStartWorkout}
      />
    );
  }

  return (
    <Shell view={view} onNavigate={setView} username={username} onLogout={onLogout}>
      {view === "progress" && (
        <Page $wide>
          <ProgressScreen stats={stats} refreshStats={refreshStats} />
        </Page>
      )}

      {view === "editor" && (
        <Page>
          <WorkoutEditor
            key={editingProgram?.id ?? "new"}
            program={editingProgram}
            onSave={handleSaveWorkout}
            onCancel={() => {
              setEditingProgram(null);
              setView("workouts");
            }}
          />
        </Page>
      )}

      {view === "workouts" && (
        <Page $wide>
          {readOnly ? (
            <Banner>
              <span>
                You&apos;re exploring a <strong>read-only demo</strong>. Run any workout, but nothing is saved.
              </span>
              <Button $variant="primary" $size="sm" onClick={onLogout}>
                Create your account
              </Button>
            </Banner>
          ) : (
            <ImportBanner username={username} onImported={refreshStats} />
          )}
          {resumeProgram && (
            <Banner>
              <span>
                Pick up where you left off in <strong>{resumeProgram.title}</strong>?
              </span>
              <BannerActions>
                <Button $variant="ghost" $size="sm" onClick={handleDiscardResume}>
                  Discard
                </Button>
                <Button $variant="primary" $size="sm" onClick={handleResume}>
                  Resume
                </Button>
              </BannerActions>
            </Banner>
          )}
          {workoutsError && (
            <Banner $error>
              <span>{workoutsError}</span>
              <Button $variant="ghost" $size="sm" onClick={reloadWorkouts}>
                Retry
              </Button>
            </Banner>
          )}
          {!workouts && !workoutsError && <Muted style={{ marginTop: 24 }}>Loading workouts…</Muted>}
          {workouts && (
            <WorkoutList
              workouts={workouts}
              readOnly={readOnly}
              getStatsFor={getStatsFor}
              getProgressFor={getProgressFor}
              onOpen={handleProgramClick}
              onCopy={handleCopy}
              onEdit={(p) => {
                setEditingProgram(p);
                setView("editor");
              }}
              onDelete={handleDelete}
              onNew={() => {
                setEditingProgram(null);
                setView("editor");
              }}
            />
          )}
        </Page>
      )}
    </Shell>
  );
}

export default App;

export const Banner = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  padding: 14px 16px;
  border-radius: var(--radius);
  border: 1px solid ${(p) => (p.$error ? "rgba(236, 143, 143, 0.4)" : "rgba(0, 183, 172, 0.45)")};
  background: ${(p) => (p.$error ? "var(--danger-soft)" : "var(--accent-soft)")};
`;

const EndSheet = styled.div`
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
`;

const EndCard = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  max-width: 480px;
  padding: 20px 20px calc(20px + env(safe-area-inset-bottom));
  border-radius: var(--radius) var(--radius) 0 0;
  background: var(--surface);
`;

const BannerActions = styled.div`
  display: flex;
  gap: 8px;
`;
