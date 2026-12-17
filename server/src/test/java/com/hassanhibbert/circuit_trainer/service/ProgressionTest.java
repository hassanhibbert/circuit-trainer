package com.hassanhibbert.circuit_trainer.service;

import com.hassanhibbert.circuit_trainer.entity.LevelOverride;
import com.hassanhibbert.circuit_trainer.repository.SessionSummary;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static com.hassanhibbert.circuit_trainer.service.Progression.Direction.DOWN;
import static com.hassanhibbert.circuit_trainer.service.Progression.Direction.SAME;
import static com.hassanhibbert.circuit_trainer.service.Progression.Direction.UP;
import static org.assertj.core.api.Assertions.assertThat;

class ProgressionTest {
    private static final Instant NOW = Instant.parse("2026-12-17T12:00:00Z");
    private static final LevelPlanner.Plan FIVE_LEVELS = plan(20 * 60, 20 * 60, 21 * 60, 22 * 60, 23 * 60);

    private static LevelPlanner.Plan plan(int... seconds) {
        List<LevelPlanner.Level> levels = new ArrayList<>();
        for (int i = 0; i < seconds.length; i++) {
            levels.add(new LevelPlanner.Level(i + 1, "L" + (i + 1), List.<LevelOverride>of(), seconds[i]));
        }
        return new LevelPlanner.Plan(levels, true);
    }

    // newest first, two days apart
    private static List<SessionSummary> sessions(int level, Integer... ratings) {
        List<SessionSummary> list = new ArrayList<>();
        for (int i = 0; i < ratings.length; i++) {
            list.add(new SessionSummary(1L, level, ratings[i], false, NOW.minus(Duration.ofDays(1 + 2L * i))));
        }
        return list;
    }

    private static Progression.Suggestion suggest(List<SessionSummary> sessions) {
        return Progression.suggest(sessions, FIVE_LEVELS, NOW);
    }

    @Test
    void firstTime_startsAtLevelOne() {
        assertThat(suggest(List.of())).extracting(Progression.Suggestion::suggestedLevel).isEqualTo(1);
    }

    @Test
    void oneTooEasy_goesUp() {
        assertThat(suggest(sessions(2, 1, 3))).satisfies(s -> {
            assertThat(s.suggestedLevel()).isEqualTo(3);
            assertThat(s.direction()).isEqualTo(UP);
        });
    }

    @Test
    void twoEasyInARow_goesUp_butOneEasyStays() {
        assertThat(suggest(sessions(2, 2, 2)).suggestedLevel()).isEqualTo(3);
        assertThat(suggest(sessions(2, 2, 3)).suggestedLevel()).isEqualTo(2);
    }

    @Test
    void justRight_andOneHard_stay() {
        assertThat(suggest(sessions(3, 3, 3)).direction()).isEqualTo(SAME);
        assertThat(suggest(sessions(3, 4, 3)).direction()).isEqualTo(SAME);
    }

    @Test
    void anyTooHard_orTwoHard_goesDown() {
        assertThat(suggest(sessions(3, 3, 5)).suggestedLevel()).isEqualTo(2);
        assertThat(suggest(sessions(3, 4, 4)).suggestedLevel()).isEqualTo(2);
        assertThat(suggest(sessions(3, 4, 4)).direction()).isEqualTo(DOWN);
    }

    @Test
    void skippedRatings_areIgnored() {
        assertThat(suggest(sessions(2, null, 2, null, 2)).suggestedLevel()).isEqualTo(3);
        assertThat(suggest(sessions(2, null, null)).direction()).isEqualTo(SAME);
    }

    @Test
    void endedEarly_staysUnlessItAlsoFeltHard() {
        SessionSummary early = new SessionSummary(1L, 3, 2, true, NOW.minus(Duration.ofDays(1)));
        SessionSummary earlyAndHard = new SessionSummary(1L, 3, 4, true, NOW.minus(Duration.ofDays(1)));

        assertThat(suggest(List.of(early)).suggestedLevel()).isEqualTo(3);
        assertThat(suggest(List.of(earlyAndHard)).suggestedLevel()).isEqualTo(2);
    }

    @Test
    void afterTwoWeeksAway_dropsOneLevel() {
        SessionSummary old = new SessionSummary(1L, 3, 1, false, NOW.minus(Duration.ofDays(15)));

        Progression.Suggestion s = suggest(List.of(old));

        assertThat(s.suggestedLevel()).isEqualTo(2);
        assertThat(s.reason()).contains("15 days");
    }

    @Test
    void neverBelowOne_andTopLevelSaysReadyForANewWorkout() {
        assertThat(suggest(sessions(1, 5)).suggestedLevel()).isEqualTo(1);

        Progression.Suggestion top = suggest(sessions(5, 1));
        assertThat(top.suggestedLevel()).isEqualTo(5);
        assertThat(top.readyForNewWorkout()).isTrue();
    }

    @Test
    void onlyRatingsAtTheCurrentLevelCount() {
        // dropped to 2 after a 5 at level 3, one 3 since then
        List<SessionSummary> history = List.of(
                new SessionSummary(1L, 2, 3, false, NOW.minus(Duration.ofDays(1))),
                new SessionSummary(1L, 3, 5, false, NOW.minus(Duration.ofDays(3))));

        assertThat(suggest(history).suggestedLevel()).isEqualTo(2);
    }

    @Test
    void sessionsFromBeforeLevels_countAsLevelOne() {
        assertThat(suggest(sessions(1, 1)).currentLevel()).isEqualTo(1);
        List<SessionSummary> old = List.of(new SessionSummary(1L, null, 1, false, NOW.minus(Duration.ofDays(1))));
        assertThat(suggest(old).suggestedLevel()).isEqualTo(2);
    }

    @Test
    void neverSuggestsALevelOverThirtyMinutes() {
        LevelPlanner.Plan stored = plan(25 * 60, 31 * 60);

        Progression.Suggestion s = Progression.suggest(sessions(1, 1), stored, NOW);

        assertThat(s.suggestedLevel()).isEqualTo(1);
        assertThat(s.reason()).contains("30 minutes");
    }

    @Test
    void aLongWorkout_canStillMoveUpToAShorterLevel() {
        LevelPlanner.Plan longBase = plan(36 * 60, 32 * 60, 28 * 60);

        assertThat(Progression.suggest(sessions(1, 1), longBase, NOW).suggestedLevel()).isEqualTo(2);
    }
}
