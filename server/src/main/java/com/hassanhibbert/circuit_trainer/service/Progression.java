package com.hassanhibbert.circuit_trainer.service;

import com.hassanhibbert.circuit_trainer.repository.SessionSummary;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

// the suggestion rules from the spec. sessions are one workout's, newest first
public final class Progression {
    static final Duration BREAK = Duration.ofDays(14);

    public enum Direction { UP, SAME, DOWN }

    public record Suggestion(int currentLevel, int suggestedLevel, Direction direction, String reason,
                             boolean readyForNewWorkout) {
    }

    private Progression() {}

    public static Suggestion suggest(List<SessionSummary> sessions, LevelPlanner.Plan plan, Instant now) {
        int top = plan.levels().size();
        if (sessions.isEmpty()) {
            return new Suggestion(1, 1, Direction.SAME, "Start at level 1", false);
        }
        SessionSummary latest = sessions.getFirst();
        // sessions from before levels existed were the base workout
        int current = Math.clamp(levelOf(latest), 1, top);

        long daysAway = Duration.between(latest.completedAt(), now).toDays();
        if (daysAway >= BREAK.toDays()) {
            return down(current, "Back after " + daysAway + " days, ease in");
        }

        if (latest.endedEarly()) {
            return latest.rating() != null && latest.rating() >= 4
                    ? down(current, "Ended early and felt hard")
                    : same(current, "Ended early last time");
        }

        // only ratings at this level count, so one hard day doesn't drop you twice
        List<Integer> ratings = sessions.stream()
                .filter(s -> s.rating() != null && levelOf(s) == current)
                .limit(2)
                .map(SessionSummary::rating)
                .toList();
        if (ratings.isEmpty()) {
            return same(current, "Rate your sessions to get suggestions");
        }
        boolean two = ratings.size() == 2;
        if (ratings.contains(5)) {
            return down(current, "Last session was too hard");
        }
        if (two && ratings.stream().allMatch(r -> r >= 4)) {
            return down(current, "Two hard sessions in a row");
        }
        if (ratings.contains(1)) {
            return up(current, plan, "Felt too easy");
        }
        if (two && ratings.stream().allMatch(r -> r <= 2)) {
            return up(current, plan, "Two easy sessions in a row");
        }
        if (ratings.getFirst() == 4) {
            return same(current, "Felt hard, stay here for now");
        }
        return same(current, "Feels about right");
    }

    private static int levelOf(SessionSummary s) {
        return s.level() == null ? 1 : s.level();
    }

    private static Suggestion same(int current, String reason) {
        return new Suggestion(current, current, Direction.SAME, reason, false);
    }

    private static Suggestion down(int current, String reason) {
        return current == 1 ? same(1, reason) : new Suggestion(current, current - 1, Direction.DOWN, reason, false);
    }

    private static Suggestion up(int current, LevelPlanner.Plan plan, String reason) {
        if (current >= plan.levels().size()) {
            return new Suggestion(current, current, Direction.SAME, "Top level done. Ready for a new workout", true);
        }
        // a level that's already long may still go up if the next one is shorter
        int next = plan.get(current + 1).estimatedSeconds();
        if (next > LevelPlanner.MAX_SECONDS && next > plan.get(current).estimatedSeconds()) {
            return same(current, "The next level runs over 30 minutes");
        }
        return new Suggestion(current, current + 1, Direction.UP, reason, false);
    }
}
