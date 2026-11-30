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
