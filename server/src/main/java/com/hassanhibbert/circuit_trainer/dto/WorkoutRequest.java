package com.hassanhibbert.circuit_trainer.dto;

import com.hassanhibbert.circuit_trainer.entity.WorkoutMode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record WorkoutRequest(
        @NotBlank @Size(max = 120) String title,
        @Size(max = 4000) String description,
        @NotNull WorkoutMode mode,
        @Min(1) @Max(14) Integer sessionsPerWeek,
        @Min(1) @Max(52) Integer programWeeks,
        @NotEmpty @Size(max = 30) List<@Valid @NotNull Section> sections,
        @Size(max = 10) List<@Valid @NotNull Level> levels
) {
    public WorkoutRequest(String title, String description, WorkoutMode mode, Integer sessionsPerWeek,
                          Integer programWeeks, List<Section> sections) {
        this(title, description, mode, sessionsPerWeek, programWeeks, sections, null);
    }

    public record Section(
            @Size(max = 3) List<@NotBlank @Size(max = 60) String> titleLines,
            @NotEmpty @Size(max = 200) List<@Valid @NotNull Exercise> exercises,
            @Min(1) @Max(20) Integer rounds
    ) {
        public Section(List<String> titleLines, List<Exercise> exercises) {
            this(titleLines, exercises, null);
        }
    }

    public record Exercise(
            @NotBlank @Size(max = 120) String title,
            @Size(max = 200) String modifier,
            @Size(max = 60) String setLabel,
            @Size(max = 60) String reps,
            @Min(1) @Max(1000) Integer targetReps,
            @Min(1) @Max(3600) Integer durationSeconds,
            @Min(0) @Max(3600) Integer restSeconds,
            @DecimalMin("0.0") @DecimalMax("2000.0") @Digits(integer = 4, fraction = 1) BigDecimal weightLb
    ) {
        public Exercise(String title, String modifier, String setLabel, String reps, Integer targetReps,
                        Integer durationSeconds, Integer restSeconds) {
            this(title, modifier, setLabel, reps, targetReps, durationSeconds, restSeconds, null);
        }
    }

    public record Level(
            @NotNull @Min(1) @Max(10) Integer level,
            @Size(max = 60) String label,
            @Size(max = 200) List<@Valid @NotNull Change> overrides
    ) {
    }

    // no exercise = sets rounds on the whole section
    public record Change(
            @NotNull @Min(0) Integer section,
            @Min(0) Integer exercise,
            @Min(1) @Max(20) Integer rounds,
            @Min(1) @Max(3600) Integer durationSeconds,
            @Min(1) @Max(1000) Integer targetReps,
            @Min(0) @Max(3600) Integer restSeconds,
            @DecimalMin("0.0") @DecimalMax("2000.0") @Digits(integer = 4, fraction = 1) BigDecimal weightLb
    ) {
        public boolean changesExercise() {
            return durationSeconds != null || targetReps != null || restSeconds != null || weightLb != null;
        }
    }
}
