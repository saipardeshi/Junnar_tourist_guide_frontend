import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ImageSwiper from "./ImageSwiper";

describe("ImageSwiper", () => {
  it("skips a photo that fails to load instead of showing a blank box", () => {
    render(<ImageSwiper name="Fort" images={["/img/missing.jpg", "/img/ok.jpg"]} />);

    fireEvent.error(screen.getByRole("img", { name: "Fort 1" }));

    expect(screen.getByRole("img", { name: "Fort 1" })).toHaveAttribute("src", "/img/ok.jpg");
    expect(screen.queryByRole("button", { name: "Next photo" })).not.toBeInTheDocument(); // only 1 left
  });

  it("shows the placeholder when every photo fails, or there are none", () => {
    const { unmount } = render(<ImageSwiper name="Fort" images={["/img/a.jpg"]} />);
    fireEvent.error(screen.getByRole("img", { name: "Fort 1" }));
    expect(screen.getByRole("img", { name: "Fort (no photo yet)" })).toBeInTheDocument();
    unmount();

    render(<ImageSwiper name="Gumbad" images={[]} />);
    expect(screen.getByRole("img", { name: "Gumbad (no photo yet)" })).toBeInTheDocument();
  });

  it("has labelled arrows and dots, and moves between photos", async () => {
    const user = userEvent.setup();
    render(<ImageSwiper name="Fort" images={["/img/1.jpg", "/img/2.jpg", "/img/3.jpg"]} />);

    await user.click(screen.getByRole("button", { name: "Next photo" }));
    expect(screen.getByRole("img", { name: "Fort 2" })).toHaveAttribute("src", "/img/2.jpg");

    await user.click(screen.getByRole("button", { name: "Show photo 3" }));
    expect(screen.getByRole("img", { name: "Fort 3" })).toHaveAttribute("src", "/img/3.jpg");

    await user.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(screen.getByRole("img", { name: "Fort 2" })).toBeInTheDocument();
  });
});
