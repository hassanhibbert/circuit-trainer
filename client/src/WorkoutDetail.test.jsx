import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WorkoutDetail } from "./WorkoutDetail";
import { toProgram } from "./useWorkouts";
import { timedWorkout } from "./test/fixtures";

vi.mock("./WorkoutHistory", () => ({ WorkoutHistory: () => null }));

beforeEach(() => {
  window.scrollTo = vi.fn();
});

const setup = () => {
  render(<WorkoutDetail program={toProgram(timedWorkout)} levels={[]} level={1} onBack={vi.fn()} onStart={vi.fn()} />);
  return userEvent.setup();
};

describe("WorkoutDetail", () => {
  it("opens the how-to for an exercise and goes back", async () => {
    const user = setup();

    await user.click(screen.getByRole("button", { name: /Jumping Jacks/ }));
    expect(screen.getByRole("heading", { name: "Jumping Jacks" })).toBeInTheDocument();
    expect(screen.getByText("Shoulders, calves, hips")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Beginner HIIT" }));
    expect(screen.getByRole("button", { name: "Start workout" })).toBeInTheDocument();
  });

  it("explains both moves when there's a choice", async () => {
    const user = setup();

    await user.click(screen.getByRole("button", { name: /Squats/ }));
    expect(screen.getByRole("region", { name: "Squats" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Goblet squats" })).toBeInTheDocument();
  });

  it("leaves rest as a plain row", () => {
    setup();
    expect(screen.getByText("Rest")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Rest/ })).not.toBeInTheDocument();
  });
});
