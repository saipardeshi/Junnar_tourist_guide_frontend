import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const get = vi.fn();
vi.mock("axios", () => ({ default: { get: (...args) => get(...args) } }));

import Hotels from "./Hotels";

// A real-world record: only what could be confirmed.
const sparse = {
  id: "h1",
  name: "Test Resort",
  type: "Resort",
  address: "Junnar",
  phone: "+91 90000 00000",
  rating: 0,
  priceRange: "",
  roomTypes: [{ name: "Lake View Room" }],
  meals: { breakfastAvailable: true, lunchAvailable: false, dinnerAvailable: false },
};

describe("Hotels page with incomplete hotel details", () => {
  it("shows no rating, asks to call for rates and lists only confirmed meals", async () => {
    get.mockResolvedValueOnce({ data: [sparse] });
    render(<Hotels />);

    expect(await screen.findByText("Test Resort")).toBeInTheDocument();
    expect(screen.queryByText("★")).not.toBeInTheDocument();
    expect(screen.getByText("Call for current rates")).toBeInTheDocument();
    expect(screen.getByText("Breakfast")).toBeInTheDocument();
    expect(screen.queryByText("Lunch")).not.toBeInTheDocument();
    expect(screen.queryByText("Dinner")).not.toBeInTheDocument();
  });

  it("shows room names without empty price or capacity lines", async () => {
    get.mockResolvedValueOnce({ data: [sparse] });
    render(<Hotels />);

    await userEvent.setup().click(await screen.findByRole("button", { name: /view rooms/i }));

    expect(screen.getByText("Lake View Room")).toBeInTheDocument();
    expect(screen.queryByText(/👥/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "+91 90000 00000" })).toHaveAttribute("href", "tel:+91 90000 00000");
  });

  it("offers no booking button or 'call' wording when there is no phone or email", async () => {
    get.mockResolvedValueOnce({
      data: [{ id: "r1", name: "Test Eatery", type: "Restaurant", rating: 0,
               googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=x" }],
    });
    render(<Hotels />);

    await userEvent.setup().click(await screen.findByRole("button", { name: /view details/i }));

    expect(screen.getByText("Rates not listed")).toBeInTheDocument();
    expect(screen.queryByText(/book now/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open in maps/i })).toBeInTheDocument();
  });

  it("still shows a rating when there is one", async () => {
    get.mockResolvedValueOnce({ data: [{ ...sparse, rating: 4.5 }] });
    render(<Hotels />);

    expect(await screen.findByText("★")).toBeInTheDocument();
  });
});
