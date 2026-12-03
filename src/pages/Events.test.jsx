import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const getEvents = vi.fn();
vi.mock("../services/api", () => ({ getEvents: (...args) => getEvents(...args) }));

import Events from "./Events";

describe("Events page", () => {
  it("shows the built-in festival calendar when the server has no events yet", async () => {
    getEvents.mockResolvedValueOnce({ data: [] });
    render(<Events />);

    expect(await screen.findByText("Chhatrapati Shivaji Maharaj Jayanti")).toBeInTheDocument();
    expect(screen.queryByText(/No events found/)).not.toBeInTheDocument();
  });

  it("shows the built-in calendar when the server can't be reached", async () => {
    getEvents.mockRejectedValueOnce(new Error("Network Error"));
    render(<Events />);

    expect(await screen.findByText("Chhatrapati Shivaji Maharaj Jayanti")).toBeInTheDocument();
  });

  it("shows the server's events when there are some", async () => {
    getEvents.mockResolvedValueOnce({ data: [
      { name: "Test Fair", month: "March", date: "1 Mar", description: "x", tag: "Cultural", icon: "" },
    ] });
    render(<Events />);

    expect(await screen.findByText("Test Fair")).toBeInTheDocument();
    expect(screen.queryByText("Chhatrapati Shivaji Maharaj Jayanti")).not.toBeInTheDocument();
  });
});
