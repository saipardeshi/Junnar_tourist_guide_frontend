import axios from "axios";

export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

const API = axios.create({
  baseURL: API_BASE_URL,
  // Render's free tier needs up to ~50s to wake from sleep. Without a timeout a request to a
  // sleeping or unreachable server leaves buttons spinning forever ("Creating account...").
  timeout: 60000,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// AUTH
export const register = (data) => API.post("/auth/register", data);
export const login    = (data) => API.post("/auth/login", data);

// PLACES
export const getAllPlaces         = ()      => API.get("/places");
export const getPlaceById         = (id)    => API.get(`/places/${id}`);
export const getPlacesByCategory  = (cat)   => API.get(`/places/category/${cat}`);
export const searchPlaces         = (name)  => API.get(`/places/search?name=${name}`);

// REVIEWS
export const getReviewsForPlace   = (placeId) => API.get(`/reviews/place/${placeId}`);
export const getReviewStats       = (placeId) => API.get(`/reviews/stats/${placeId}`);
export const addReview            = (data)    => API.post("/reviews", data);
export const deleteReview         = (id)      => API.delete(`/reviews/${id}`);

// ITINERARIES
export const getMyItineraries  = ()     => API.get("/itineraries");
export const createItinerary   = (data) => API.post("/itineraries", data);
export const deleteItinerary   = (id)   => API.delete(`/itineraries/${id}`);

// USER PROFILE & FAVOURITES
export const getProfile        = ()         => API.get("/user/profile");
export const updateProfile     = (data)     => API.put("/user/profile", data);
export const toggleFavourite   = (placeId)  => API.post(`/user/favourites/${placeId}`);
export const getFavourites     = ()         => API.get("/user/favourites");

// HOTELS — type "All" (or none) lists every hotel
export const getHotels = (type) =>
  API.get(!type || type === "All" ? "/hotels" : `/hotels/type/${encodeURIComponent(type)}`);

// A hotel's Google photo, loaded through our backend so the Google API key stays private
export const hotelPhotoUrl = (photoName) =>
  `${API_BASE_URL}/hotels/photo?name=${encodeURIComponent(photoName)}`;

// EVENTS
export const getEvents         = ()      => API.get("/events");
export const adminAddEvent     = (data)  => API.post("/admin/events", data);
export const adminDeleteEvent  = (id)    => API.delete(`/admin/events/${id}`);

// ADMIN
export const getAdminStats     = ()      => API.get("/admin/stats");
export const getAdminUsers     = ()      => API.get("/admin/users");
export const adminAddPlace     = (data)  => API.post("/admin/places", data);
export const adminUpdatePlace  = (id, d) => API.put(`/admin/places/${id}`, d);
export const adminDeletePlace  = (id)    => API.delete(`/admin/places/${id}`);
export const adminDeleteReview = (id)    => API.delete(`/admin/reviews/${id}`);

// CONTACT
export const submitContact = (data) => API.post("/contact", data);

// WEATHER — proxied by the backend so the OpenWeatherMap key never reaches the browser
export const getWeather = () => API.get("/weather");

export { API };