// "Similar mindset" score: weighted tag overlap between two profiles, 0–100.

const norm = (s) => String(s).trim().toLowerCase();

function shared(a = [], b = []) {
  const set = new Set(b.map(norm));
  return a.filter((x) => set.has(norm(x)));
}

function ratio(common, a = [], b = []) {
  const smaller = Math.min(a.length, b.length);
  return smaller ? common.length / smaller : 0;
}

export function matchProfiles(me, other) {
  if (!me || !other) return null;

  const sharedInterests = shared(other.interests, me.interests);
  const sharedSkills = shared(other.skills, me.skills);
  // Complementary knowledge: they know what I want to learn, or the reverse.
  const canTeachMe = shared(other.skills, me.wantsToLearn);
  const canLearnFromMe = shared(other.wantsToLearn, me.skills);
  const sharedGoals = shared(other.lookingFor, me.lookingFor);

  const score =
    45 * ratio(sharedInterests, other.interests, me.interests) +
    20 * ratio(sharedSkills, other.skills, me.skills) +
    25 * Math.max(
      ratio(canTeachMe, other.skills, me.wantsToLearn),
      ratio(canLearnFromMe, other.wantsToLearn, me.skills)
    ) +
    10 * ratio(sharedGoals, other.lookingFor, me.lookingFor);

  return {
    score: Math.round(Math.min(100, score)),
    sharedInterests,
    sharedSkills,
    canTeachMe,
    canLearnFromMe,
    sharedGoals,
  };
}

// "Kindred minds": the strongest matches, one per city and far enough away to be worth a line
// across the globe. `scored` must already be sorted best match first.
export function pickKindred(scored, me, { max = 6, minKm = 1200, distanceKm } = {}) {
  const picked = [];
  const cities = new Set([String(me.city || '').toLowerCase()]);
  for (const person of scored) {
    if (picked.length >= max) break;
    const city = String(person.city || '').toLowerCase();
    if (cities.has(city)) continue;
    if (distanceKm && distanceKm(me, person) < minKm) continue;
    cities.add(city);
    picked.push(person);
  }
  return picked;
}
