import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const getHotels = vi.fn();
vi.mock("../services/api", () => ({
  getHotels: (...args) => getHotels(...args),
  hotelPhotoUrl: (name) => `/api/hotels/photo?name=${encodeURIComponent(name)}`,
}));

import Hotels from "./Hotels";

const hotel = (id, name, extra = {}) => ({ id, name, type: "Hotel", rating: 0, roomTypes: [], ...extra });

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

const cardNames = () => screen.queryAllByRole("heading", { level: 3 }).map(h => h.textContent);

describe("Hotels page with incomplete hotel details", () => {
  it("shows no rating, asks to call for rates and lists only confirmed meals", async () => {
    getHotels.mockResolvedValueOnce({ data: [sparse] });
    render(<Hotels />);

    expect(await screen.findByText("Test Resort")).toBeInTheDocument();
    expect(screen.queryByText("★")).not.toBeInTheDocument();
    expect(screen.getByText("Call for current rates")).toBeInTheDocument();
    expect(screen.getByText("Breakfast")).toBeInTheDocument();
    expect(screen.queryByText("Lunch")).not.toBeInTheDocument();
    expect(screen.queryByText("Dinner")).not.toBeInTheDocument();
  });

  it("shows room names without empty price or capacity lines", async () => {
    getHotels.mockResolvedValueOnce({ data: [sparse] });
    render(<Hotels />);

    await userEvent.setup().click(await screen.findByRole("button", { name: /view rooms/i }));

    expect(screen.getByText("Lake View Room")).toBeInTheDocument();
    expect(screen.queryByText(/👥/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "+91 90000 00000" })).toHaveAttribute("href", "tel:+91 90000 00000");
  });

  it("offers no booking button or 'call' wording when there is no phone or email", async () => {
    getHotels.mockResolvedValueOnce({
      data: [{ id: "r1", name: "Test Eatery", type: "Restaurant", rating: 0,
               googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=x" }],
    });
    render(<Hotels />);

    await userEvent.setup().click(await screen.findByRole("button", { name: /view details/i }));

    expect(screen.getByText("Rates not listed")).toBeInTheDocument();
    expect(screen.queryByText(/book now/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /open in maps/i })).toBeInTheDocument();
  });

  it("'+N more' reveals the hidden amenities and can collapse them again", async () => {
    getHotels.mockResolvedValueOnce({ data: [{ ...sparse, amenities: ["A1", "A2", "A3", "A4", "Banquet Hall", "Free Parking"] }] });
    const user = userEvent.setup();
    render(<Hotels />);

    expect(await screen.findByText("✓ A4")).toBeInTheDocument();
    expect(screen.queryByText("✓ Banquet Hall")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "+2 more" }));
    expect(screen.getByText("✓ Banquet Hall")).toBeInTheDocument();
    expect(screen.getByText("✓ Free Parking")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show less" }));
    expect(screen.queryByText("✓ Banquet Hall")).not.toBeInTheDocument();
  });

  it("still shows a rating when there is one", async () => {
    getHotels.mockResolvedValueOnce({ data: [{ ...sparse, rating: 4.5 }] });
    render(<Hotels />);

    expect(await screen.findByText("★")).toBeInTheDocument();
  });
});

describe("Hotels page loading", () => {
  it("asks the API for the chosen type", async () => {
    getHotels.mockResolvedValue({ data: [] });
    const user = userEvent.setup();
    render(<Hotels />);
    await screen.findByText("No hotels found.");

    await user.click(screen.getByRole("button", { name: "Lodge" }));

    expect(getHotels).toHaveBeenLastCalledWith("Lodge");
    getHotels.mockReset();
  });

  it("ignores a slow reply for a filter the user already left", async () => {
    let answerLodge;
    getHotels.mockImplementation((type) => {
      if (type === "Lodge") return new Promise(resolve => { answerLodge = resolve; });
      return Promise.resolve({ data: [hotel("1", "Everyone A"), hotel("2", "Everyone B")] });
    });
    const user = userEvent.setup();
    render(<Hotels />);
    await screen.findByText("Everyone A");

    await user.click(screen.getByRole("button", { name: "Lodge" }));   // slow request
    await user.click(screen.getByRole("button", { name: "All" }));     // user moves on
    await screen.findByText("Everyone A");
    await act(async () => { answerLodge({ data: [hotel("2", "Everyone B")] }); });  // stale reply

    expect(cardNames()).toEqual(["Everyone A", "Everyone B"]);
    getHotels.mockReset();
  });

  it("explains a failed load instead of claiming there are no hotels, and can retry", async () => {
    getHotels.mockRejectedValueOnce(Object.assign(new Error("timeout"), { code: "ECONNABORTED" }));
    getHotels.mockResolvedValueOnce({ data: [hotel("1", "Back Online")] });
    const user = userEvent.setup();
    render(<Hotels />);

    expect(await screen.findByRole("alert")).toHaveTextContent(/waking up/i);
    expect(screen.queryByText("No hotels found.")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Back Online")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("clears the previous filter's hotels when the new filter fails", async () => {
    getHotels.mockResolvedValueOnce({ data: [hotel("1", "Old List")] });
    getHotels.mockRejectedValueOnce({ response: { status: 500, data: {} } });
    const user = userEvent.setup();
    render(<Hotels />);
    await screen.findByText("Old List");

    await user.click(screen.getByRole("button", { name: "Resort" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load hotels. Please try again.");
    expect(screen.queryByText("Old List")).not.toBeInTheDocument();
  });
});

describe("Hotels page with live Google details", () => {
  const PHOTO = "places/ChIJgrapecity0001/photos/AXphoto0000001";
  const linked = (google, extra = {}) => hotel("g1", "Hotel The Grapecity", {
    rating: 4.0, googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=x", google, ...extra,
  });
  const google = {
    rating: 4.5, reviewCount: 543, mapsUrl: "https://maps.google.com/?cid=1", phone: "075881 83707",
    website: null, openNow: true, openingHours: ["Monday: Open 24 hours", "Tuesday: Open 24 hours"],
    businessStatus: "OPERATIONAL", photo: { name: PHOTO, authorName: "Asha P", authorUrl: "https://maps.google.com/contrib/1" },
  };

  it("shows Google's rating with review count, open status, photo with credit, and the Google Maps credit", async () => {
    getHotels.mockResolvedValueOnce({ data: [linked(google)] });
    render(<Hotels />);

    expect(await screen.findByText("Hotel The Grapecity")).toBeInTheDocument();
    expect(screen.getByTitle("Google rating")).toHaveTextContent("★ 4.5(543)");   // Google's, not our 4.0
    expect(screen.getByText("Open now")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Hotel The Grapecity" }))
      .toHaveAttribute("src", `/api/hotels/photo?name=${encodeURIComponent(PHOTO)}`);
    expect(screen.getByRole("link", { name: "Photo: Asha P" })).toHaveAttribute("href", "https://maps.google.com/contrib/1");
    expect(screen.getByText(/from Google Maps/)).toBeInTheDocument();
  });

  it("uses Google's phone, Maps link and opening hours when we have none", async () => {
    getHotels.mockResolvedValueOnce({ data: [linked(google)] });
    render(<Hotels />);

    await userEvent.setup().click(await screen.findByRole("button", { name: /view rooms/i }));

    expect(screen.getByRole("link", { name: /book now/i })).toHaveAttribute("href", "tel:075881 83707");
    expect(screen.getByRole("link", { name: /open in maps/i })).toHaveAttribute("href", "https://maps.google.com/?cid=1");
    expect(screen.getByText("Monday: Open 24 hours")).toBeInTheDocument();
    expect(screen.queryByText("Rates not listed")).not.toBeInTheDocument();
  });

  it("our own phone number wins over Google's", async () => {
    getHotels.mockResolvedValueOnce({ data: [linked(google, { phone: "+91 75881 83707" })] });
    render(<Hotels />);

    await userEvent.setup().click(await screen.findByRole("button", { name: /view rooms/i }));

    expect(screen.getByRole("link", { name: /book now/i })).toHaveAttribute("href", "tel:+91 75881 83707");
  });

  it("flags closed businesses", async () => {
    getHotels.mockResolvedValueOnce({ data: [
      linked({ ...google, openNow: false }),
      hotel("g2", "Gone Hotel", { google: { businessStatus: "CLOSED_PERMANENTLY", openingHours: [] } }),
    ] });
    render(<Hotels />);

    expect(await screen.findByText("Closed now")).toBeInTheDocument();
    expect(screen.getByText("Permanently closed")).toBeInTheDocument();
  });

  it("falls back to the slim header when the Google photo fails to load", async () => {
    getHotels.mockResolvedValueOnce({ data: [linked(google)] });
    render(<Hotels />);

    fireEvent.error(await screen.findByRole("img", { name: "Hotel The Grapecity" }));

    expect(screen.queryByRole("img", { name: "Hotel The Grapecity" })).not.toBeInTheDocument();
    expect(screen.queryByText("Photo: Asha P")).not.toBeInTheDocument();
  });

  it("without Google data the card shows only our own details and no Google credit", async () => {
    getHotels.mockResolvedValueOnce({ data: [linked(undefined)] });
    render(<Hotels />);

    expect(await screen.findByText("Hotel The Grapecity")).toBeInTheDocument();
    expect(screen.queryByTitle("Google rating")).not.toBeInTheDocument();
    expect(screen.getByText("★")).toBeInTheDocument();       // our own 4.0
    expect(screen.queryByText(/from Google Maps/)).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});

describe("Hotels page meal menus", () => {
  it("opens on the first meal that has a menu, not always breakfast", async () => {
    getHotels.mockResolvedValueOnce({
      data: [hotel("m1", "Lunch Place", { meals: { breakfastAvailable: false, lunchAvailable: true, lunchMenu: "Veg thali" } })],
    });
    render(<Hotels />);

    await userEvent.setup().click(await screen.findByRole("button", { name: /view rooms/i }));

    expect(screen.getByText("Veg thali")).toBeInTheDocument();
  });

  it("switches menus when another meal is picked", async () => {
    getHotels.mockResolvedValueOnce({
      data: [hotel("m2", "Two Meals", { meals: {
        breakfastAvailable: true, breakfastMenu: "Poha",
        dinnerAvailable: true, dinnerMenu: "Bhakri" } })],
    });
    const user = userEvent.setup();
    render(<Hotels />);
    await user.click(await screen.findByRole("button", { name: /view rooms/i }));
    expect(screen.getByText("Poha")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Dinner" }));

    expect(screen.getByText("Bhakri")).toBeInTheDocument();
    expect(screen.queryByText("Poha")).not.toBeInTheDocument();
  });
});
