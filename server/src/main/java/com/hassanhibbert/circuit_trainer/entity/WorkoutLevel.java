package com.hassanhibbert.circuit_trainer.entity;

import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "workout_levels")
public class WorkoutLevel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "workout_id", nullable = false)
    private Workout workout;

    @Column(name = "level", nullable = false)
    private int level;

    @Column(name = "label", length = 60)
    private String label;

    @ElementCollection
    @CollectionTable(name = "workout_level_overrides", joinColumns = @JoinColumn(name = "level_id"))
    @OrderColumn(name = "position")
    private List<LevelOverride> overrides = new ArrayList<>();

    protected WorkoutLevel() {}

    public WorkoutLevel(int level, String label, List<LevelOverride> overrides) {
        this.level = level;
        this.label = label;
        this.overrides.addAll(overrides);
    }

    void attachTo(Workout workout) {
        this.workout = workout;
    }

    public Long getId() { return id; }

    public int getLevel() { return level; }

    public String getLabel() { return label; }

    public List<LevelOverride> getOverrides() { return overrides; }
}
