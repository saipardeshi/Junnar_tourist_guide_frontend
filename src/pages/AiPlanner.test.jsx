import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

const getAllPlaces = vi.fn();
vi.mock("../services/api", () => ({ getAllPlaces: (...args) => getAllPlaces(...args) }));

import AiPlanner from "./AiPlanner";

const PLACES = [
  { id: "p1", name: "Shivneri Fort", category: "Fort" },
  { id: "p2", name: "Lenyadri Caves", category: "Cave" },
];

describe("Trip planner", () => {
  it("does not claim to be AI (the plan is rule-based)", async () => {
    getAllPlaces.mockResolvedValueOnce({ data: PLACES });
    const { container } = render(<MemoryRouter><AiPlanner /></MemoryRouter>);

    expect(await screen.findByText("PLAN YOUR TRIP")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\bAI\b|AI-POWERED/);
  });

  it("shows the plan straight away, with no fake 'Generating...' pause", async () => {
    getAllPlaces.mockResolvedValueOnce({ data: PLACES });
    const user = userEvent.setup();
    render(<MemoryRouter><AiPlanner /></MemoryRouter>);

    await user.click(await screen.findByRole("button", { name: /Heritage & History/ }));
    await user.click(screen.getByRole("button", { name: /Next: Duration/ }));
    await user.click(screen.getByRole("button", { name: /Next: Select Places/ }));
    await user.click(await screen.findByRole("button", { name: /Generate Itinerary/ }));

    // Rendered synchronously by the click: no waiting, so the old 1.5 s delay would fail here.
    expect(screen.getByText("2-DAY JUNNAR ADVENTURE")).toBeInTheDocument();
    expect(screen.getByText("DAY 1")).toBeInTheDocument();
    expect(screen.queryByText(/Generating/)).not.toBeInTheDocument();
  });
});
