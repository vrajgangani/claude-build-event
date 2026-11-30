# Indie World

A 3D world map for finding indie hackers with a similar mindset: near you, in your city, your state, your country, or anywhere.

This is a front-end demo. There is no backend and no sign-in; the members on the map are generated sample data, and your own profile is kept in your browser.

## What it does

- Rotating Mapbox globe with clusters of members.
- Search a city, state or country (try "Ahmedabad") and the camera flies down to it in 3D. Columns show where members are concentrated; avatars appear as you get closer.
- "Similar mindset only" keeps people who match you 40% or more, based on shared interests, shared skills, what you can teach each other, and what you are both looking for.
- Click anyone to see their profile and why you match.
- "Profile" lets you set your city, interests, skills and goals. Your city is suggested from your IP address.

## Run it

1. Create a `.env` file in the project root containing your public Mapbox token under the name `VITE_MAPBOX_ACCESS_TOKEN`.
2. Install and start:

```bash
npm install
npm run dev
```

`npm run build` writes the static site to `dist/`, which can be hosted anywhere. The Mapbox token is baked into the build, so restrict it to your site's URL in the Mapbox dashboard.

## Where things are

- `src/App.jsx`: state, filtering, camera targets.
- `src/components/WorldMap.jsx`: the Mapbox map, clusters, 3D columns, avatar pins, fly-to animation.
- `src/components/Panels.jsx`: filter panel, person drawer, profile form.
- `src/data/seedPeople.js`: sample members and cities.
- `src/services/matching.js`: the match score.
- `src/services/geo.js`: IP location, distances, map framing.
