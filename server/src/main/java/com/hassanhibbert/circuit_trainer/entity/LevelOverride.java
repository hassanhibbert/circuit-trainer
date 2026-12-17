package com.hassanhibbert.circuit_trainer.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.math.BigDecimal;

// exerciseIndex null = section override (rounds only)
@Embeddable
public class LevelOverride {
    @Column(name = "section_index", nullable = false)
    private int sectionIndex;

    @Column(name = "exercise_index")
    private Integer exerciseIndex;

    @Column(name = "rounds")
    private Integer rounds;

    @Column(name = "duration_seconds")
    private Integer durationSeconds;

    @Column(name = "target_reps")
    private Integer targetReps;

    @Column(name = "rest_seconds")
    private Integer restSeconds;

    @Column(name = "weight_lb", precision = 5, scale = 1)
    private BigDecimal weightLb;

    protected LevelOverride() {}

    public LevelOverride(int sectionIndex, Integer exerciseIndex, Integer rounds, Integer durationSeconds,
                         Integer targetReps, Integer restSeconds, BigDecimal weightLb) {
        this.sectionIndex = sectionIndex;
        this.exerciseIndex = exerciseIndex;
        this.rounds = rounds;
        this.durationSeconds = durationSeconds;
        this.targetReps = targetReps;
        this.restSeconds = restSeconds;
        this.weightLb = weightLb;
    }

    public int getSectionIndex() { return sectionIndex; }

    public Integer getExerciseIndex() { return exerciseIndex; }

    public Integer getRounds() { return rounds; }

    public Integer getDurationSeconds() { return durationSeconds; }

    public Integer getTargetReps() { return targetReps; }

    public Integer getRestSeconds() { return restSeconds; }

    public BigDecimal getWeightLb() { return weightLb; }
}
