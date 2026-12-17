package com.hassanhibbert.circuit_trainer.service;

import com.hassanhibbert.circuit_trainer.entity.LevelOverride;
import com.hassanhibbert.circuit_trainer.entity.Workout;
import com.hassanhibbert.circuit_trainer.entity.WorkoutExercise;
import com.hassanhibbert.circuit_trainer.entity.WorkoutLevel;
import com.hassanhibbert.circuit_trainer.entity.WorkoutMode;
import com.hassanhibbert.circuit_trainer.entity.WorkoutSection;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class LevelPlannerTest {
    private static WorkoutExercise timed(String title, int seconds, String weight) {
        return new WorkoutExercise(title, null, null, null, null, seconds, null,
                weight == null ? null : new BigDecimal(weight));
    }

    // 2 min warm-up + 3 rounds of 3 min = 11 min
    private static Workout circuit() {
        Workout workout = new Workout(null, "Circuit", null, WorkoutMode.TIMED, null, null);
        workout.replaceSections(List.of(
                new WorkoutSection("Warm-Up", List.of(timed("Arm Circles", 120, null))),
                new WorkoutSection("Circuit", 3, List.of(
                        timed("Swing", 40, "35"), timed("Rest", 20, null),
                        timed("Goblet Squat", 40, "35"), timed("Rest", 20, null),
                        timed("Push-Ups", 40, null), timed("Rest", 20, null)))));
        return workout;
    }

    @Test
    void generatesFiveLevels_oneChangeEach_roundsFirst() {
        LevelPlanner.Plan plan = LevelPlanner.plan(circuit());

        assertThat(plan.generated()).isTrue();
        assertThat(plan.levels()).extracting(LevelPlanner.Level::label)
                .containsExactly("Start", "Adds 1 round", "Longer work periods", "Shorter rest", "Adds 1 round");
        assertThat(plan.levels().getFirst().estimatedSeconds()).isEqualTo(660);
        assertThat(plan.get(2).overrides()).singleElement()
                .satisfies(o -> assertThat(o.getRounds()).isEqualTo(4));
    }

    @Test
    void levelsOnlyGetHarder_andNeverTouchTheWarmUp() {
        LevelPlanner.Plan plan = LevelPlanner.plan(circuit());

        assertThat(plan.levels()).allSatisfy(l -> assertThat(l.overrides())
                .noneMatch(o -> o.getSectionIndex() == 0));
        assertThat(plan.get(3).overrides()).filteredOn(o -> o.getDurationSeconds() != null)
                .extracting(LevelOverride::getDurationSeconds).containsOnly(45);
    }

    @Test
    void neverGoesOverThirtyMinutes_skipsRoundsAndWork_endsWithWeight() {
        Workout workout = new Workout(null, "Long", null, WorkoutMode.TIMED, null, null);
        // 6 rounds of 5 min = 30 min, rest already at the minimum
        workout.replaceSections(List.of(new WorkoutSection("Circuit", 6, List.of(
                timed("Swing", 290, "35"), timed("Rest", 10, null)))));

        LevelPlanner.Plan plan = LevelPlanner.plan(workout);

        assertThat(plan.levels()).extracting(LevelPlanner.Level::label).containsExactly("Start", "50 lb on Swing");
        assertThat(plan.top().estimatedSeconds()).isEqualTo(LevelPlanner.MAX_SECONDS);
    }

    @Test
    void manualWorkouts_addRepsAndCutRest() {
        Workout workout = new Workout(null, "Sets", null, WorkoutMode.MANUAL, null, null);
        workout.replaceSections(List.of(new WorkoutSection(null, List.of(
                new WorkoutExercise("Swing", null, "Set 1 of 2", "15 reps", 15, null, 60),
                new WorkoutExercise("Swing", null, "Set 2 of 2", "15 reps", 15, null, 60)))));

        LevelPlanner.Plan plan = LevelPlanner.plan(workout);

        assertThat(plan.levels()).extracting(LevelPlanner.Level::label)
                .startsWith("Start", "Adds 2 reps per set", "Shorter rest", "Adds 2 reps per set");
        assertThat(plan.get(2).overrides()).extracting(LevelOverride::getTargetReps).containsOnly(17);
    }

    @Test
    void everyMinuteBlocks_getMoreReps_notLongerMinutes() {
        Workout workout = new Workout(null, "EMOM", null, WorkoutMode.TIMED, null, null);
        workout.replaceSections(List.of(new WorkoutSection("EMOM 10 minutes", List.of(
                new WorkoutExercise("Two-hand swing", null, "Minute 1", "10 reps", 10, 60, null),
                new WorkoutExercise("Glute bridge", null, "Minute 2", "15", null, 60, null)))));

        LevelPlanner.Plan plan = LevelPlanner.plan(workout);

        assertThat(plan.get(2).overrides()).singleElement().satisfies(o -> {
            assertThat(o.getTargetReps()).isEqualTo(12);
            assertThat(o.getDurationSeconds()).isNull();
        });
    }

    @Test
    void nothingToChange_meansFewerLevels() {
        Workout workout = new Workout(null, "Stretch", null, WorkoutMode.TIMED, null, null);
        workout.replaceSections(List.of(new WorkoutSection("Cooldown", List.of(timed("Hamstring Stretch", 60, null)))));

        assertThat(LevelPlanner.plan(workout).levels()).hasSize(1);
    }

    @Test
    void savedLevels_areUsedAsWritten() {
        Workout workout = circuit();
        workout.replaceLevels(List.of(new WorkoutLevel(1, "Easy", List.of()),
                new WorkoutLevel(2, "Heavy", List.of(new LevelOverride(1, 0, null, null, null, null, new BigDecimal("50"))))));

        LevelPlanner.Plan plan = LevelPlanner.plan(workout);

        assertThat(plan.generated()).isFalse();
        assertThat(plan.levels()).extracting(LevelPlanner.Level::label).containsExactly("Easy", "Heavy");
        assertThat(plan.top().estimatedSeconds()).isEqualTo(660);
    }
}
