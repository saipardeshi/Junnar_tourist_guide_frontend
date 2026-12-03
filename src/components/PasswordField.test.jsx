import { describe, expect, it } from "vitest";
import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PasswordField from "./PasswordField";

function Harness() {
  const [value, setValue] = useState("");
  return <PasswordField placeholder="Password" value={value} onChange={e => setValue(e.target.value)} />;
}

describe("PasswordField", () => {
  it("hides the password until Show is pressed, then hides it again", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByPlaceholderText("Password");
    await user.type(input, "secret1");

    expect(input).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveValue("secret1");
  });

  it("the toggle is visible (not the browser's default black text)", () => {
    render(<Harness />);
    expect(screen.getByRole("button", { name: "Show password" })).toHaveStyle({ color: "#b0b0b0" });
  });
});
