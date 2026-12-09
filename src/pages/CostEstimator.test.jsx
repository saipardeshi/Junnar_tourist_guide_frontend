import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CostEstimator from "./CostEstimator";

async function estimate({ people, transport }) {
  const user = userEvent.setup();
  render(<CostEstimator />);
  if (people) {
    const peopleInput = screen.getAllByRole("spinbutton")[0];
    await user.clear(peopleInput);
    await user.type(peopleInput, String(people));
  }
  if (transport) await user.click(screen.getByText(transport));
  await user.click(screen.getByRole("button", { name: /calculate budget/i }));
}

describe("Trip cost estimator", () => {
  it("shows a single rupee sign in the contingency tip", async () => {
    await estimate({});   // defaults: 2 people, 2 days, bus, budget stay, moderate food
    // 600 transport + 1,200 stay + 1,600 food = 3,400; 15% = 510
    expect(screen.getByText(/Carry extra ₹510 as contingency/)).toBeInTheDocument();
    expect(screen.queryByText(/₹₹/)).not.toBeInTheDocument();
  });

  it("needs one bike per 2 people", async () => {
    await estimate({ people: 4, transport: "Bike" });
    // 2 bikes x ₹200 x 2 days = 800; stay 600 x 2 days x 2 rooms = 2,400; food 400 x 2 x 4 = 3,200
    expect(screen.getByText("₹6,400")).toBeInTheDocument();
  });

  it("still needs one cab per 4 people", async () => {
    await estimate({ people: 5, transport: "Cab" });
    // 2 cabs x ₹800 x 2 days = 3,200; stay 600 x 2 x 3 rooms = 3,600; food 400 x 2 x 5 = 4,000
    expect(screen.getByText("₹10,800")).toBeInTheDocument();
  });
});
