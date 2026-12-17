package com.hassanhibbert.circuit_trainer.service;

import com.hassanhibbert.circuit_trainer.entity.LevelOverride;
import com.hassanhibbert.circuit_trainer.entity.Workout;
import com.hassanhibbert.circuit_trainer.entity.WorkoutExercise;
import com.hassanhibbert.circuit_trainer.entity.WorkoutLevel;
import com.hassanhibbert.circuit_trainer.entity.WorkoutMode;
import com.hassanhibbert.circuit_trainer.entity.WorkoutSection;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.regex.Pattern;

// works out a workout's levels: the ones it was saved with, or 5 generated ones that each
// change one thing (rounds, then work, then rest, weight last) and stay under the time cap
public final class LevelPlanner {
    public static final int MAX_SECONDS = 30 * 60;
    static final int GENERATED_LEVELS = 5;
    static final List<BigDecimal> KETTLEBELLS_LB = List.of(new BigDecimal("35"), new BigDecimal("50"));

    private static final Pattern REST = Pattern.compile("^(rest|get ready)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern NOT_MAIN = Pattern.compile("warm|cool|stretch", Pattern.CASE_INSENSITIVE);
    private static final int MIN_TIMED_REST = 10;
    private static final int MIN_MANUAL_REST = 15;
    // rough guess for a set with no time on it
    private static final int SECONDS_PER_REP = 3;
    private static final int SECONDS_PER_UNTIMED_SET = 30;

    public record Level(int level, String label, List<LevelOverride> overrides, int estimatedSeconds) {
    }

    public record Plan(List<Level> levels, boolean generated) {
        public Level top() { return levels.getLast(); }

        public Level get(int level) { return levels.get(Math.clamp(level, 1, levels.size()) - 1); }
    }

    private enum Lever { ROUNDS, WORK, REST, WEIGHT }

    private LevelPlanner() {}

    public static Plan plan(Workout workout) {
        Shape base = Shape.of(workout);
        if (!workout.getLevels().isEmpty()) {
            List<Level> levels = new ArrayList<>();
            for (WorkoutLevel l : workout.getLevels()) {
                levels.add(new Level(l.getLevel(), l.getLabel(), l.getOverrides(),
                        base.with(l.getOverrides()).estimatedSeconds()));
            }
            return new Plan(levels, false);
        }
        return new Plan(generate(base), true);
    }

    static List<Level> generate(Shape base) {
        List<Level> levels = new ArrayList<>();
        levels.add(new Level(1, "Start", List.of(), base.estimatedSeconds()));
        Shape current = base;
        List<Lever> cycle = List.of(Lever.ROUNDS, Lever.WORK, Lever.REST);
        int start = 0;
        while (levels.size() < GENERATED_LEVELS) {
            Shape next = null;
            String label = null;
            for (int i = 0; i < cycle.size() && next == null; i++) {
                int index = (start + i) % cycle.size();
                Shape candidate = current.copy();
                String applied = candidate.apply(cycle.get(index));
                if (applied != null && fits(candidate, current)) {
                    next = candidate;
                    label = applied;
                    start = index + 1;
                }
            }
            if (next == null) {
                Shape candidate = current.copy();
                label = candidate.apply(Lever.WEIGHT);
                if (label == null) {
                    break;
                }
                next = candidate;
            }
            levels.add(new Level(levels.size() + 1, label, base.diff(next), next.estimatedSeconds()));
            current = next;
        }
        return levels;
    }

    // a workout already over the cap can still get shorter rest
    private static boolean fits(Shape candidate, Shape current) {
        int seconds = candidate.estimatedSeconds();
        return seconds <= MAX_SECONDS || seconds <= current.estimatedSeconds();
    }

    static final class Shape {
        final WorkoutMode mode;
        final List<Part> sections;

        private Shape(WorkoutMode mode, List<Part> sections) {
            this.mode = mode;
            this.sections = sections;
        }

        static Shape of(Workout workout) {
            List<Part> parts = new ArrayList<>();
            for (WorkoutSection s : workout.getSections()) {
                List<Move> moves = new ArrayList<>();
                for (WorkoutExercise e : s.getExercises()) {
                    moves.add(new Move(e.getTitle(), e.getReps() != null, e.getDurationSeconds(), e.getTargetReps(),
                            e.getRestSeconds(), e.getWeightLb()));
                }
                boolean main = s.getTitle() == null || !NOT_MAIN.matcher(s.getTitle()).find();
                parts.add(new Part(main, s.getRounds(), moves));
            }
            return new Shape(workout.getMode(), parts);
        }

        Shape copy() {
            return new Shape(mode, sections.stream().map(Part::copy).toList());
        }

        Shape with(List<LevelOverride> overrides) {
            Shape shape = copy();
            for (LevelOverride o : overrides) {
                if (o.getSectionIndex() >= shape.sections.size()) {
                    continue;
                }
                Part part = shape.sections.get(o.getSectionIndex());
                if (o.getExerciseIndex() == null) {
                    part.rounds = o.getRounds();
                } else if (o.getExerciseIndex() < part.moves.size()) {
                    Move move = part.moves.get(o.getExerciseIndex());
                    if (o.getDurationSeconds() != null) move.duration = o.getDurationSeconds();
                    if (o.getTargetReps() != null) move.reps = o.getTargetReps();
                    if (o.getRestSeconds() != null) move.rest = o.getRestSeconds();
                    if (o.getWeightLb() != null) move.weight = o.getWeightLb();
                }
            }
            return shape;
        }

        int estimatedSeconds() {
            int total = 0;
            for (Part part : sections) {
                int once = 0;
                for (Move move : part.moves) {
                    if (mode == WorkoutMode.TIMED) {
                        once += move.duration == null ? 0 : move.duration;
                    } else {
                        once += move.duration != null ? move.duration
                                : move.reps != null ? move.reps * SECONDS_PER_REP : SECONDS_PER_UNTIMED_SET;
                        once += move.rest == null ? 0 : move.rest;
                    }
                }
                total += once * part.rounds;
            }
            return total;
        }

        // changes this shape one step, returns a label, or null if the lever has nothing to change
        String apply(Lever lever) {
            return switch (lever) {
                case ROUNDS -> addRound();
                case WORK -> addWork();
                case REST -> cutRest();
                case WEIGHT -> addWeight();
            };
        }

        private String addRound() {
            boolean changed = false;
            for (Part part : sections) {
                if (part.main && part.baseRounds > 1 && part.rounds < 20) {
                    part.rounds++;
                    changed = true;
                }
            }
            return changed ? "Adds 1 round" : null;
        }

        private String addWork() {
            boolean seconds = false;
            boolean reps = false;
            for (Move move : mainMoves()) {
                if (move.isRest()) {
                    continue;
                }
                // a timed move with a rep target keeps its time (every-minute blocks stay a minute)
                if (move.reps != null) {
                    move.reps = Math.min(1000, move.reps + 2);
                    reps = true;
                } else if (move.duration != null && !move.repBased) {
                    move.duration = Math.min(3600, move.duration + (move.duration < 60 ? 5 : 10));
                    seconds = true;
                }
            }
            if (seconds) return "Longer work periods";
            return reps ? "Adds 2 reps per set" : null;
        }

        private String cutRest() {
            boolean changed = false;
            for (Move move : mainMoves()) {
                if (mode == WorkoutMode.TIMED && move.isRest() && move.duration != null) {
                    int cut = Math.max(MIN_TIMED_REST, move.duration - (move.duration > 30 ? 10 : 5));
                    changed |= cut < move.duration;
                    move.duration = cut;
                } else if (mode == WorkoutMode.MANUAL && move.rest != null) {
                    int cut = Math.max(MIN_MANUAL_REST, move.rest - (move.rest > 30 ? 10 : 5));
                    changed |= cut < move.rest;
                    move.rest = cut;
                }
            }
            return changed ? "Shorter rest" : null;
        }

        // one move at a time, the same move in every set and round
        private String addWeight() {
            for (Move move : mainMoves()) {
                BigDecimal heavier = heavierBell(move.weight);
                if (heavier != null && !move.isRest()) {
                    String title = move.title;
                    BigDecimal from = move.weight;
                    for (Move same : mainMoves()) {
                        if (same.title.equals(title) && same.weight != null && same.weight.compareTo(from) == 0) {
                            same.weight = heavier;
                        }
                    }
                    return heavier.stripTrailingZeros().toPlainString() + " lb on " + title;
                }
            }
            return null;
        }

        private List<Move> mainMoves() {
            return sections.stream().filter(p -> p.main).flatMap(p -> p.moves.stream()).toList();
        }

        // overrides that turn base into target, only the values that differ
        List<LevelOverride> diff(Shape target) {
            List<LevelOverride> overrides = new ArrayList<>();
            for (int s = 0; s < sections.size(); s++) {
                Part from = sections.get(s);
                Part to = target.sections.get(s);
                if (from.rounds != to.rounds) {
                    overrides.add(new LevelOverride(s, null, to.rounds, null, null, null, null));
                }
                for (int e = 0; e < from.moves.size(); e++) {
                    Move a = from.moves.get(e);
                    Move b = to.moves.get(e);
                    Integer duration = Objects.equals(a.duration, b.duration) ? null : b.duration;
                    Integer reps = Objects.equals(a.reps, b.reps) ? null : b.reps;
                    Integer rest = Objects.equals(a.rest, b.rest) ? null : b.rest;
                    BigDecimal weight = a.weight == null || b.weight == null || a.weight.compareTo(b.weight) == 0
                            ? null : b.weight;
                    if (duration != null || reps != null || rest != null || weight != null) {
                        overrides.add(new LevelOverride(s, e, null, duration, reps, rest, weight));
                    }
                }
            }
            return overrides;
        }
    }

    private static BigDecimal heavierBell(BigDecimal weight) {
        if (weight == null) {
            return null;
        }
        return KETTLEBELLS_LB.stream().filter(bell -> bell.compareTo(weight) > 0).findFirst().orElse(null);
    }

    static final class Part {
        final boolean main;
        final int baseRounds;
        int rounds;
        final List<Move> moves;

        Part(boolean main, int rounds, List<Move> moves) {
            this(main, rounds, rounds, moves);
        }

        private Part(boolean main, int baseRounds, int rounds, List<Move> moves) {
            this.main = main;
            this.baseRounds = baseRounds;
            this.rounds = rounds;
            this.moves = moves;
        }

        Part copy() {
            return new Part(main, baseRounds, rounds, moves.stream().map(Move::copy).toList());
        }
    }

    static final class Move {
        final String title;
        // planned as reps ("15", "6 each leg"), so its time is a window, not work
        final boolean repBased;
        Integer duration;
        Integer reps;
        Integer rest;
        BigDecimal weight;

        Move(String title, boolean repBased, Integer duration, Integer reps, Integer rest, BigDecimal weight) {
            this.title = title;
            this.repBased = repBased;
            this.duration = duration;
            this.reps = reps;
            this.rest = rest;
            this.weight = weight;
        }

        boolean isRest() { return REST.matcher(title.trim()).find(); }

        Move copy() { return new Move(title, repBased, duration, reps, rest, weight); }
    }
}
