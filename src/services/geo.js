// Location helpers: IP lookup, distance maths, map framing, density grid.

// Approximate location from the visitor's IP address (city level, no permission prompt).
export async function locateByIp() {
  try {
    const res = await fetch('https://ipapi.co/json/');
    if (!res.ok) return null;
    const d = await res.json();
    if (!Number.isFinite(d.latitude) || !Number.isFinite(d.longitude)) return null;
    return {
      city: d.city || '',
      region: d.region || '',
      country: d.country_name || '',
      lat: d.latitude,
      lng: d.longitude,
    };
  } catch (e) {
    return null;
  }
}

export function haversineKm(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function nearestOf(point, places) {
  let best = null;
  let bestKm = Infinity;
  places.forEach((pl) => {
    const km = haversineKm(point, pl);
    if (km < bestKm) {
      best = pl;
      bestKm = km;
    }
  });
  return { place: best, km: bestKm };
}

// [minLng, minLat, maxLng, maxLat] around a set of points, or null if there are none.
export function bboxOfPoints(points) {
  if (!points.length) return null;
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  points.forEach((p) => {
    minLng = Math.min(minLng, p.lng);
    maxLng = Math.max(maxLng, p.lng);
    minLat = Math.min(minLat, p.lat);
    maxLat = Math.max(maxLat, p.lat);
  });
  const padLng = Math.max(0.01, (maxLng - minLng) * 0.08);
  const padLat = Math.max(0.01, (maxLat - minLat) * 0.08);
  return [minLng - padLng, Math.max(-85, minLat - padLat), maxLng + padLng, Math.min(85, maxLat + padLat)];
}

// Bucket people into ~500 m grid cells; each cell becomes a 3D column on the map.
export function buildDensityCells(people, cellDeg = 0.0045) {
  const cells = new Map();
  people.forEach((p) => {
    const lngStep = cellDeg / Math.max(0.2, Math.cos((p.lat * Math.PI) / 180));
    const row = Math.floor(p.lat / cellDeg);
    const col = Math.floor(p.lng / lngStep);
    const key = `${row}:${col}:${lngStep.toFixed(5)}`;
    const cell = cells.get(key) || { row, col, lngStep, count: 0 };
    cell.count += 1;
    cells.set(key, cell);
  });

  const gap = 0.07;
  const features = [];
  cells.forEach((c) => {
    const south = (c.row + gap) * cellDeg;
    const north = (c.row + 1 - gap) * cellDeg;
    const west = (c.col + gap) * c.lngStep;
    const east = (c.col + 1 - gap) * c.lngStep;
    features.push({
      type: 'Feature',
      properties: { count: c.count },
      geometry: {
        type: 'Polygon',
        coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]],
      },
    });
  });
  return { type: 'FeatureCollection', features };
}

// Points along the shortest path over the globe between two places.
// Longitudes are unwrapped (may pass ±180) so the line never jumps across the map.
export function greatCircleArc(from, to, steps = 80) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const lat1 = toRad(from.lat);
  const lng1 = toRad(from.lng);
  const lat2 = toRad(to.lat);
  const lng2 = toRad(to.lng);
  const d =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((lat2 - lat1) / 2) ** 2 +
          Math.cos(lat1) * Math.cos(lat2) * Math.sin((lng2 - lng1) / 2) ** 2
      )
    );
  if (d < 1e-6) return [[from.lng, from.lat], [to.lng, to.lat]];

  const coords = [];
  let prevLng = from.lng;
  for (let i = 0; i <= steps; i += 1) {
    const f = i / steps;
    const a = Math.sin((1 - f) * d) / Math.sin(d);
    const b = Math.sin(f * d) / Math.sin(d);
    const x = a * Math.cos(lat1) * Math.cos(lng1) + b * Math.cos(lat2) * Math.cos(lng2);
    const y = a * Math.cos(lat1) * Math.sin(lng1) + b * Math.cos(lat2) * Math.sin(lng2);
    const z = a * Math.sin(lat1) + b * Math.sin(lat2);
    const lat = toDeg(Math.atan2(z, Math.hypot(x, y)));
    let lng = toDeg(Math.atan2(y, x));
    while (lng - prevLng > 180) lng -= 360;
    while (lng - prevLng < -180) lng += 360;
    prevLng = lng;
    coords.push([lng, lat]);
  }
  return coords;
}

// The first `t` (0–1) of a line, ending on an interpolated point so growth looks continuous.
export function sliceLine(coords, t) {
  if (t >= 1) return coords;
  const pos = (coords.length - 1) * Math.max(0, t);
  const idx = Math.floor(pos);
  const frac = pos - idx;
  const out = coords.slice(0, idx + 1);
  const a = coords[idx];
  const b = coords[idx + 1];
  if (b && frac > 0) out.push([a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac]);
  return out;
}

export function pointOnLine(coords, t) {
  const part = sliceLine(coords, Math.min(1, Math.max(0, t)));
  return part[part.length - 1];
}
