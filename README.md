# Junnar Tourist Guide — Frontend

Web app for exploring Junnar, Maharashtra: forts, caves, temples and nature spots, with a trip planner, map, hotels, events and a cost estimator. Built with React + Vite.

Live: https://junnar-tourist-guide-frontend.vercel.app · Backend: [Junnar_tourist_guide_backend](https://github.com/saipardeshi/Junnar_tourist_guide_backend)

## Tech Stack

- React 18, Vite 5, React Router v6
- Axios: one shared client that sends the JWT as a Bearer token and times out after 60 s
- Leaflet with OpenStreetMap tiles (maps)
- Three.js, React Three Fiber, Drei (3D background)
- Vitest + Testing Library, ESLint · GitHub Actions CI
- Deployed on Vercel

## Getting Started

1. Install: `npm install`
2. Create a `.env` file in the project root:

   ```env
   VITE_API_URL=http://localhost:8080/api
   ```

   `VITE_API_URL` must end with `/api`. Anything in a `VITE_` variable is built into the public JavaScript, so never put an API key there; the weather and Google keys live on the backend. `.env` should never be committed.
3. Start the [backend](https://github.com/saipardeshi/Junnar_tourist_guide_backend) on port 8080
4. Run: `npm run dev` — app at `http://localhost:5173`. The port is fixed: the backend only accepts browser requests from port 5173, so if it is busy Vite stops instead of moving to another port.

| Command | Effect |
|---|---|
| `npm run dev` | Dev server |
| `npm test` | Run the tests (Vitest) |
| `npm run lint` | ESLint |
| `npm run build` | Generates `sitemap.xml`, then builds for production |
| `npm run preview` | Preview the production build |

## Features

- Places: browse, search, filter by category, detail page with reviews and ratings
- Interactive map of all spots, with "use my location"
- Trip planner: builds a morning / afternoon / evening plan from your travel style (rule-based, no AI)
- Saved itineraries and cost estimator
- Hotels with type filters, and live Google Maps ratings, photos and hours once the backend is configured
- Events (built-in festival calendar when none are stored), travel tips and local experiences
- Register / login with show-password toggle, profile and favourites
- Admin dashboard: stats, users, manage places / events / reviews
- SEO: generated sitemap and `robots.txt`

## Tests and CI

- `npm test` runs 45 tests: the API client, login / register, hotels, events, the trip planner, the cost estimator, the photo slider and the password field.
- GitHub Actions runs the tests and a production build on every push to `main` and every pull request. Lint runs too, but does not block yet (see below).

## Deployment

Deployed on Vercel. `vercel.json` rewrites all routes to `index.html` so React Router works on refresh. Set only `VITE_API_URL` in the Vercel project settings.

## Known Gaps

- The JWT is kept in `localStorage`, where a script injection bug could read it. Moving it to an httpOnly cookie needs the API on the same site, e.g. through a Vercel rewrite
- ESLint reports 5 older errors (React hook rules), so lint is not a blocking CI step yet
- White text on the orange buttons is below the recommended contrast
- The weather widget is built but not placed on any page yet
- A few places and one experience still need real photos

## Author

Sai Pardeshi — [GitHub](https://github.com/saipardeshi) · [LinkedIn](https://linkedin.com/in/sai-pardeshi)
