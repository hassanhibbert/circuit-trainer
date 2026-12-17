package com.hassanhibbert.circuit_trainer.dto;

import com.hassanhibbert.circuit_trainer.service.Progression;

public record WorkoutProgress(
        Long workoutId,
        int currentLevel,
        int suggestedLevel,
        int topLevel,
        Progression.Direction direction,
        String reason,
        String suggestedLabel,
        boolean readyForNewWorkout
) {
}
