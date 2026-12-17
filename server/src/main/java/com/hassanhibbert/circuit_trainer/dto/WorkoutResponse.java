package com.hassanhibbert.circuit_trainer.dto;

import com.hassanhibbert.circuit_trainer.entity.LevelOverride;
import com.hassanhibbert.circuit_trainer.entity.Workout;
import com.hassanhibbert.circuit_trainer.entity.WorkoutExercise;
import com.hassanhibbert.circuit_trainer.entity.WorkoutMode;
import com.hassanhibbert.circuit_trainer.entity.WorkoutSection;
import com.hassanhibbert.circuit_trainer.service.LevelPlanner;

import java.math.BigDecimal;
import java.util.List;

public record WorkoutResponse(
        Long id,
        String title,
        String description,
        WorkoutMode mode,
        Integer sessionsPerWeek,
        Integer programWeeks,
        boolean builtIn,
        List<Section> sections,
        // generated = built from the rules, not saved with the workout
        boolean levelsGenerated,
        List<Level> levels
) {
    public record Section(Long id, List<String> titleLines, int rounds, List<Exercise> exercises) {
        static Section fromEntity(WorkoutSection section) {
            List<String> lines = section.getTitle() == null ? List.of() : List.of(section.getTitle().split("\n"));
            return new Section(section.getId(), lines, section.getRounds(),
                    section.getExercises().stream().map(Exercise::fromEntity).toList());
        }
    }

    public record Exercise(Long id, String title, String modifier, String setLabel, String reps,
                           Integer targetReps, Integer durationSeconds, Integer restSeconds, BigDecimal weightLb) {
        static Exercise fromEntity(WorkoutExercise e) {
            return new Exercise(e.getId(), e.getTitle(), e.getModifier(), e.getSetLabel(), e.getReps(),
                    e.getTargetReps(), e.getDurationSeconds(), e.getRestSeconds(), e.getWeightLb());
        }
    }

    public record Level(int level, String label, int estimatedSeconds, List<Change> overrides) {
        static Level from(LevelPlanner.Level l) {
            return new Level(l.level(), l.label(), l.estimatedSeconds(),
                    l.overrides().stream().map(Change::fromEntity).toList());
        }
    }

    public record Change(int section, Integer exercise, Integer rounds, Integer durationSeconds,
                         Integer targetReps, Integer restSeconds, BigDecimal weightLb) {
        static Change fromEntity(LevelOverride o) {
            return new Change(o.getSectionIndex(), o.getExerciseIndex(), o.getRounds(), o.getDurationSeconds(),
                    o.getTargetReps(), o.getRestSeconds(), o.getWeightLb());
        }
    }

    public static WorkoutResponse fromEntity(Workout w) {
        LevelPlanner.Plan plan = LevelPlanner.plan(w);
        return new WorkoutResponse(w.getId(), w.getTitle(), w.getDescription(), w.getMode(),
                w.getSessionsPerWeek(), w.getProgramWeeks(), w.isBuiltIn(),
                w.getSections().stream().map(Section::fromEntity).toList(),
                plan.generated(), plan.levels().stream().map(Level::from).toList());
    }
}
