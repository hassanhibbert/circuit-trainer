package com.hassanhibbert.circuit_trainer.service;

import com.hassanhibbert.circuit_trainer.dto.WorkoutProgress;
import com.hassanhibbert.circuit_trainer.entity.Workout;
import com.hassanhibbert.circuit_trainer.exception.ResourceNotFoundException;
import com.hassanhibbert.circuit_trainer.repository.SessionSummary;
import com.hassanhibbert.circuit_trainer.repository.WorkoutRepository;
import com.hassanhibbert.circuit_trainer.repository.WorkoutSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ProgressService {
    private final WorkoutRepository workoutRepository;
    private final WorkoutSessionRepository sessionRepository;
    private final Clock clock;

    public ProgressService(WorkoutRepository workoutRepository, WorkoutSessionRepository sessionRepository, Clock clock) {
        this.workoutRepository = workoutRepository;
        this.sessionRepository = sessionRepository;
        this.clock = clock;
    }

    public List<WorkoutProgress> forAll(Long ownerId) {
        Map<Long, List<SessionSummary>> byWorkout = sessionRepository.findSummaries(ownerId).stream()
                .collect(Collectors.groupingBy(SessionSummary::workoutId));
        return workoutRepository.findAllVisibleTo(ownerId).stream()
                .map(w -> progress(w, byWorkout.getOrDefault(w.getId(), List.of())))
                .toList();
    }

    public WorkoutProgress forWorkout(Long workoutId, Long ownerId) {
        Workout workout = workoutRepository.findVisibleTo(workoutId, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout", workoutId));
        return progress(workout, sessionRepository.findSummaries(ownerId, workoutId));
    }

    private WorkoutProgress progress(Workout workout, List<SessionSummary> sessions) {
        LevelPlanner.Plan plan = LevelPlanner.plan(workout);
        Progression.Suggestion s = Progression.suggest(sessions, plan, clock.instant());
        return new WorkoutProgress(workout.getId(), s.currentLevel(), s.suggestedLevel(), plan.levels().size(),
                s.direction(), s.reason(), plan.get(s.suggestedLevel()).label(), s.readyForNewWorkout());
    }
}
