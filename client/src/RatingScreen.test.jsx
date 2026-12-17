import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextTime, RatingScreen } from "./RatingScreen";

describe("RatingScreen", () => {
  it("saves with one tap on a rating, along with the toggle and note", async () => {
    const onSubmit = vi.fn();
    render(<RatingScreen initialEndedEarly={false} onSubmit={onSubmit} />);

    await userEvent.click(screen.getByLabelText("Ended early"));
    await userEvent.type(screen.getByPlaceholderText("e.g. left wrist sore"), "left wrist sore");
    await userEvent.click(screen.getByRole("button", { name: /Hard$/ }));

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledWith({ rating: 4, endedEarly: true, notes: "left wrist sore" });
  });

  it("skipping saves a null rating", async () => {
    const onSubmit = vi.fn();
    render(<RatingScreen initialEndedEarly onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole("button", { name: "Skip" }));

    expect(onSubmit).toHaveBeenCalledWith({ rating: null, endedEarly: true, notes: null });
  });
});

describe("NextTime", () => {
  it("shows the next level and what changes", () => {
    render(<NextTime progress={{ suggestedLevel: 3, suggestedLabel: "Adds 1 round", reason: "Felt too easy" }} />);

    expect(screen.getByText("Next time: Level 3 (adds 1 round)")).toBeInTheDocument();
  });

  it("says when the top level is done", () => {
    render(<NextTime progress={{ suggestedLevel: 5, readyForNewWorkout: true, reason: "Top level done" }} />);

    expect(screen.getByText("Ready for a new workout")).toBeInTheDocument();
  });
});
