# Argon — The 3D Indie Hacker World.

An interactive 3D spatial village and directory where indie hackers around the globe claim a 3D cabin pinned to their city, customize their miniature coding & desk setup (MacBook Pro, Studio Displays, Ultrawide monitors, mechanical keyboards, coffee mugs, desk lamps), and showcase their SaaS product on an elevated rooftop billboard.

The globe uses MapLibre with public CARTO vector tiles, so it needs no Mapbox token; an internet connection is required for map tiles.

Built in **React.js + Three.js** and styled strictly with the **Mobbin Design System (`DESIGN-mobbin.md`)**:
- **Gallery-White Monochrome Chrome:** `#ffffff` canvas, `#f3f3f3` soft containers, `#f0f0f0` borderless inputs, `#e0e0e0` 1px hairlines, and `#141414` near-black ink.
- **Single Commercial Accent:** `#0066ff` Electric Blue reserved strictly for Featured cabins and Verified MRR badges.
- **Geometry:** `9999px` stadium pills for all interactive buttons/toggles/nav, `24px` card geometry, `30%` iOS-style squircles for SaaS logos, and grayscale founder portraits.
- **Typography:** Variable `652` display/headings with declarative terminal periods, `456` body text, and `300` light lead subtitles.

## Quick Start

```bash
cd /Users/vraj.g/Desktop/lab/Argon
npm install
npm run dev
```

## Connecting Live Credentials (X.com OAuth 2.0 + Supabase)

1. Copy `.env.example` to `.env.local` (or click the **API Keys** button in the top navigation bar inside the app):
   - `VITE_SUPABASE_URL`: Your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase public anon key
   - `VITE_X_CLIENT_ID`: Your X.com (Twitter) OAuth 2.0 Client ID
2. Run the SQL schema provided inside the **API Keys** modal (or in `src/services/authAndDb.js`) in your Supabase SQL Editor.
# claude-build-event
