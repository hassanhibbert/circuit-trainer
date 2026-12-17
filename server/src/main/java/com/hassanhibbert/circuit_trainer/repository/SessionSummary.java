package com.hassanhibbert.circuit_trainer.repository;

import java.time.Instant;

public record SessionSummary(Long workoutId, Integer level, Integer rating, boolean endedEarly, Instant completedAt) {
}
