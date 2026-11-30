# Indie World

A 3D world map for finding indie hackers with a similar mindset: near you, in your city, your state, your country, or anywhere.

This is a front-end demo. There is no backend and no sign-in; the members on the map are generated sample data (their profile photos are stock portraits from randomuser.me), and your own profile is kept in your browser.

## What it does

- Rotating Mapbox globe with clusters of members.
- Kindred lines: warm arcs draw themselves from you to your six strongest matches in other parts of the world, with light travelling along them. The dock at the bottom lists the same people; click one to fly there along a bright line.
- Hand control: click "Control with your hand" and steer the globe with a bare hand in front of the webcam. Pinch and drag to spin it, pinch a person to visit them, move two pinching hands apart to zoom. Tracking runs in the browser; no video leaves the device.
- Wave hello: wave your hand (or press "Wave hello" in a profile) and a greeting travels along the line to that person. With no profile open, it goes to all six kindred minds. This is a demo, so nothing is actually sent.
- Search a city, state or country (try "Ahmedabad") and the camera flies down to it in 3D. Columns show where members are concentrated; avatars appear as you get closer.
- "Similar mindset only" keeps people who match you 40% or more, based on shared interests, shared skills, what you can teach each other, and what you are both looking for.
- Click anyone to see their profile and why you match.
- "Profile" lets you set your city, interests, skills and goals. Your city is suggested from your IP address.

## Screenshots

**Rotating globe with member clusters** (457 members across 39 cities)

![Globe view](docs/screenshots/globe.jpg)

**Profile setup: "Tell us about you"**

![Profile setup](docs/screenshots/onboarding.jpg)

**3D city view with match percentages (Ahmedabad)**

![3D city view](docs/screenshots/city-3d.jpg)

## Demo talking points

- **A 3D world of indie hackers.** The home screen is a rotating Mapbox globe with glowing clusters showing where the community lives: 457 members across 39 cities.
- **Find people by place.** Type a city, state or country, or tap World, Near me, your city, state or country. Search "Ahmedabad" for the demo.
- **Cinematic fly-to.** Picking a place flies the camera from the globe down into a tilted 3D view of it. Columns rise where members are concentrated, and avatars appear as you get closer.
- **Similar-mindset matching.** One toggle keeps only people who match you 40% or more. The score comes from shared interests, shared skills, what you can teach each other and what you're both looking for.
- **Profiles that explain the match.** Click anyone to see their match percentage, the reasons for it, what they've built and how far away they are. Your own profile (city suggested from your IP, plus interests, skills and goals) drives every match.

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
- `src/components/HandControl.jsx`: webcam, hand tracking (MediaPipe), the hand cursor.
- `src/services/handGestures.js`: turns hand landmarks into pinch-drag, tap, zoom and wave.
