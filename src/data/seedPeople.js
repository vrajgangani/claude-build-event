// Static demo community: fictional indie hackers generated deterministically
// across world cities, so the map is always populated the same way.

export const INTERESTS = [
  'AI agents', 'SaaS', 'Dev tools', 'Open source', 'Mobile apps', 'No-code',
  'Fintech', 'Creator economy', 'E-commerce', 'Gaming', 'EdTech', 'Health tech',
  'Climate', 'Design', 'Productivity', 'Marketplaces', 'Hardware', 'Newsletters',
  'Bootstrapping', 'Build in public',
];

export const SKILLS = [
  'React', 'Next.js', 'Node.js', 'Python', 'TypeScript', 'Swift', 'Flutter',
  'Rust', 'Go', 'Postgres', 'AI / LLMs', 'UI design', 'Growth marketing', 'SEO',
  'Copywriting', 'Sales', 'DevOps', 'Data science', 'Product', 'Community',
];

export const LOOKING_FOR = [
  'Co-founder', 'Feedback', 'Accountability buddy', 'Coffee chats',
  'Beta users', 'Collaborators', 'Mentorship', 'Friends',
];

// n = how many demo members live there
export const CITIES = [
  { city: 'Ahmedabad', region: 'Gujarat', country: 'India', lat: 23.0225, lng: 72.5714, n: 42 },
  { city: 'Surat', region: 'Gujarat', country: 'India', lat: 21.1702, lng: 72.8311, n: 18 },
  { city: 'Vadodara', region: 'Gujarat', country: 'India', lat: 22.3072, lng: 73.1812, n: 10 },
  { city: 'Bengaluru', region: 'Karnataka', country: 'India', lat: 12.9716, lng: 77.5946, n: 22 },
  { city: 'Mumbai', region: 'Maharashtra', country: 'India', lat: 19.076, lng: 72.8777, n: 16 },
  { city: 'Pune', region: 'Maharashtra', country: 'India', lat: 18.5204, lng: 73.8567, n: 8 },
  { city: 'Delhi', region: 'Delhi', country: 'India', lat: 28.6139, lng: 77.209, n: 12 },
  { city: 'Hyderabad', region: 'Telangana', country: 'India', lat: 17.385, lng: 78.4867, n: 9 },
  { city: 'San Francisco', region: 'California', country: 'United States', lat: 37.7749, lng: -122.4194, n: 26 },
  { city: 'Los Angeles', region: 'California', country: 'United States', lat: 34.0522, lng: -118.2437, n: 12 },
  { city: 'New York', region: 'New York', country: 'United States', lat: 40.7128, lng: -74.006, n: 22 },
  { city: 'Austin', region: 'Texas', country: 'United States', lat: 30.2672, lng: -97.7431, n: 12 },
  { city: 'Seattle', region: 'Washington', country: 'United States', lat: 47.6062, lng: -122.3321, n: 9 },
  { city: 'Miami', region: 'Florida', country: 'United States', lat: 25.7617, lng: -80.1918, n: 8 },
  { city: 'Toronto', region: 'Ontario', country: 'Canada', lat: 43.6532, lng: -79.3832, n: 10 },
  { city: 'Vancouver', region: 'British Columbia', country: 'Canada', lat: 49.2827, lng: -123.1207, n: 7 },
  { city: 'Mexico City', region: 'Mexico City', country: 'Mexico', lat: 19.4326, lng: -99.1332, n: 8 },
  { city: 'São Paulo', region: 'São Paulo', country: 'Brazil', lat: -23.5505, lng: -46.6333, n: 10 },
  { city: 'Buenos Aires', region: 'Buenos Aires', country: 'Argentina', lat: -34.6037, lng: -58.3816, n: 7 },
  { city: 'London', region: 'England', country: 'United Kingdom', lat: 51.5074, lng: -0.1278, n: 20 },
  { city: 'Berlin', region: 'Berlin', country: 'Germany', lat: 52.52, lng: 13.405, n: 14 },
  { city: 'Amsterdam', region: 'North Holland', country: 'Netherlands', lat: 52.3676, lng: 4.9041, n: 10 },
  { city: 'Paris', region: 'Île-de-France', country: 'France', lat: 48.8566, lng: 2.3522, n: 12 },
  { city: 'Lisbon', region: 'Lisbon', country: 'Portugal', lat: 38.7223, lng: -9.1393, n: 10 },
  { city: 'Barcelona', region: 'Catalonia', country: 'Spain', lat: 41.3874, lng: 2.1686, n: 9 },
  { city: 'Stockholm', region: 'Stockholm', country: 'Sweden', lat: 59.3293, lng: 18.0686, n: 6 },
  { city: 'Warsaw', region: 'Masovia', country: 'Poland', lat: 52.2297, lng: 21.0122, n: 6 },
  { city: 'Dubai', region: 'Dubai', country: 'United Arab Emirates', lat: 25.2048, lng: 55.2708, n: 8 },
  { city: 'Tel Aviv', region: 'Tel Aviv', country: 'Israel', lat: 32.0853, lng: 34.7818, n: 7 },
  { city: 'Lagos', region: 'Lagos', country: 'Nigeria', lat: 6.5244, lng: 3.3792, n: 8 },
  { city: 'Nairobi', region: 'Nairobi', country: 'Kenya', lat: -1.2921, lng: 36.8219, n: 6 },
  { city: 'Cape Town', region: 'Western Cape', country: 'South Africa', lat: -33.9249, lng: 18.4241, n: 6 },
  { city: 'Singapore', region: 'Singapore', country: 'Singapore', lat: 1.3521, lng: 103.8198, n: 12 },
  { city: 'Canggu', region: 'Bali', country: 'Indonesia', lat: -8.6478, lng: 115.1385, n: 10 },
  { city: 'Bangkok', region: 'Bangkok', country: 'Thailand', lat: 13.7563, lng: 100.5018, n: 8 },
  { city: 'Tokyo', region: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, n: 12 },
  { city: 'Seoul', region: 'Seoul', country: 'South Korea', lat: 37.5665, lng: 126.978, n: 8 },
  { city: 'Sydney', region: 'New South Wales', country: 'Australia', lat: -33.8688, lng: 151.2093, n: 10 },
  { city: 'Melbourne', region: 'Victoria', country: 'Australia', lat: -37.8136, lng: 144.9631, n: 7 },
];

// Loose "mindsets": most people draw their interests and skills from one of these,
// which is what makes some members clearly more similar to each other than others.
const TRIBES = [
  { interests: ['AI agents', 'SaaS', 'Dev tools', 'Open source', 'Build in public'], skills: ['React', 'Node.js', 'Python', 'TypeScript', 'AI / LLMs', 'Postgres'] },
  { interests: ['Bootstrapping', 'SaaS', 'Marketplaces', 'E-commerce', 'Newsletters'], skills: ['Growth marketing', 'SEO', 'Copywriting', 'Sales', 'Product'] },
  { interests: ['Mobile apps', 'Design', 'Productivity', 'Creator economy', 'No-code'], skills: ['Swift', 'Flutter', 'UI design', 'Product', 'Community'] },
  { interests: ['Fintech', 'Health tech', 'Climate', 'Hardware', 'EdTech', 'Gaming'], skills: ['Rust', 'Go', 'DevOps', 'Data science', 'Python'] },
];

const FIRST_NAMES = [
  'Aarav', 'Maya', 'Liam', 'Sofia', 'Noah', 'Priya', 'Kenji', 'Elena', 'Omar', 'Zoe',
  'Lucas', 'Ananya', 'Mateo', 'Hana', 'Jonas', 'Aisha', 'Diego', 'Freya', 'Kofi', 'Mei',
  'Rohan', 'Clara', 'Tariq', 'Nina', 'Felix', 'Isha', 'Pablo', 'Yuki', 'Emil', 'Leila',
  'Arjun', 'Ines', 'Sam', 'Tara', 'Viktor', 'Chloe', 'Dev', 'Amara', 'Hugo', 'Kavya',
];

const LAST_NAMES = [
  'Shah', 'Kim', 'Muller', 'Silva', 'Patel', 'Tanaka', 'Novak', 'Okafor', 'Rossi', 'Chen',
  'Mehta', 'Dubois', 'Larsen', 'Haddad', 'Costa', 'Nguyen', 'Reyes', 'Iyer', 'Berg', 'Mwangi',
  'Desai', 'Park', 'Moreau', 'Santos', 'Khan', 'Ito', 'Weber', 'Adeyemi', 'Rao', 'Lind',
];

const PROJECT_PREFIX = ['Ship', 'Launch', 'Pixel', 'Stack', 'Loop', 'Nova', 'Mint', 'Orbit', 'Quill', 'Tide', 'Ember', 'Atlas'];
const PROJECT_SUFFIX = ['ly', 'Kit', 'Base', 'Pilot', 'Deck', 'Flow', 'Board', 'Desk', 'Lab', 'Hub'];
const PROJECT_THING = [
  'analytics dashboard', 'waitlist builder', 'invoice tool', 'feedback widget', 'AI writing assistant',
  'habit tracker', 'booking app', 'changelog tool', 'screenshot API', 'newsletter platform',
  'job board', 'uptime monitor', 'form builder', 'link-in-bio page', 'support chatbot',
];
const PROJECT_AUDIENCE = [
  'solo founders', 'freelancers', 'small agencies', 'indie game devs', 'creators',
  'local shops', 'remote teams', 'students', 'open-source maintainers', 'coaches',
];

const AVATAR_COLORS = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#059669', '#0891b2', '#4f46e5', '#b45309', '#be123c', '#0d9488'];

// Profile photos come from the Random User project (randomuser.me), which serves 100 portraits
// per gender at fixed URLs. First names decide which set, so a photo fits its name.
const FEMININE_NAMES = new Set([
  'Maya', 'Sofia', 'Priya', 'Elena', 'Zoe', 'Ananya', 'Hana', 'Aisha', 'Freya', 'Mei',
  'Clara', 'Nina', 'Isha', 'Yuki', 'Leila', 'Ines', 'Tara', 'Chloe', 'Amara', 'Kavya',
]);

function hashOf(key) {
  let h = 7;
  const s = String(key || 'x');
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return h;
}

// The same person always gets the same photo. `size` is 'med' (72px) or 'large' (128px).
export function portraitUrlFor(firstName, key, size = 'med') {
  const set = FEMININE_NAMES.has(firstName) ? 'women' : 'men';
  const sizePath = size === 'large' ? '' : `${size}/`;
  return `https://randomuser.me/api/portraits/${sizePath}${set}/${hashOf(key) % 100}.jpg`;
}

export function avatarColorFor(key) {
  let h = 7;
  const s = String(key || 'x');
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

// Small seeded random generator (mulberry32) so the data is identical on every load.
function seededRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

function pickSome(rand, list, min, max) {
  const count = min + Math.floor(rand() * (max - min + 1));
  const pool = [...list];
  const out = [];
  while (out.length < count && pool.length) {
    out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  }
  return out;
}

const pickOne = (rand, list) => list[Math.floor(rand() * list.length)];

// Roughly bell-shaped offset in [-1, 1].
const spread = (rand) => (rand() + rand() + rand() - 1.5) / 1.5;

function makePerson(rand, id, place) {
  const first = pickOne(rand, FIRST_NAMES);
  const last = pickOne(rand, LAST_NAMES);
  const username = `${first}${last}`.toLowerCase() + Math.floor(rand() * 90 + 10);
  const tribe = pickOne(rand, TRIBES);
  const coreInterests = pickSome(rand, tribe.interests, 2, 3);
  const interests = [...coreInterests, ...pickSome(rand, INTERESTS.filter((x) => !coreInterests.includes(x)), 1, 2)];
  const coreSkills = pickSome(rand, tribe.skills, 2, 3);
  const skills = [...coreSkills, ...pickSome(rand, SKILLS.filter((x) => !coreSkills.includes(x)), 0, 1)];
  const wantsToLearn = pickSome(rand, SKILLS.filter((s) => !skills.includes(s)), 1, 3);
  const built = pickSome(rand, PROJECT_THING, 1, 2).map((thing) => ({
    name: pickOne(rand, PROJECT_PREFIX) + pickOne(rand, PROJECT_SUFFIX),
    oneLiner: `A ${thing} for ${pickOne(rand, PROJECT_AUDIENCE)}.`,
  }));
  // Snap to a handful of neighbourhood hubs so 3D density columns stack up.
  const hubStep = 0.0125;
  const hubLat = place.lat + Math.round(spread(rand) * 4) * hubStep;
  const hubLng = place.lng + Math.round(spread(rand) * 4) * hubStep;

  return {
    id,
    username,
    name: `${first} ${last}`,
    handle: `@${username}`,
    avatarColor: avatarColorFor(username),
    avatarUrl: portraitUrlFor(first, username),
    avatarUrlLarge: portraitUrlFor(first, username, 'large'),
    city: place.city,
    region: place.region,
    country: place.country,
    lat: hubLat + spread(rand) * 0.004,
    lng: hubLng + spread(rand) * 0.004,
    bio: `Building in ${interests[0].toLowerCase()} and ${interests[1].toLowerCase()}. ${skills[0]} by trade, currently learning ${wantsToLearn[0]}.`,
    interests,
    skills,
    wantsToLearn,
    built,
    lookingFor: pickSome(rand, LOOKING_FOR, 1, 3),
  };
}

function generateSeedPeople() {
  const rand = seededRandom(0x1357);
  const people = [];
  CITIES.forEach((place) => {
    for (let i = 0; i < place.n; i += 1) {
      people.push(makePerson(rand, `m-${people.length}`, place));
    }
  });
  return people;
}

export const SEED_PEOPLE = generateSeedPeople();

// The visitor's own profile until they edit it.
export const DEFAULT_ME = {
  id: 'me',
  isMe: true,
  name: 'You',
  handle: '@you',
  avatarColor: '#141414',
  city: 'Ahmedabad',
  region: 'Gujarat',
  country: 'India',
  lat: 23.0325,
  lng: 72.5614,
  bio: 'Indie hacker shipping small products.',
  interests: ['AI agents', 'SaaS', 'Dev tools', 'Build in public'],
  skills: ['React', 'Node.js', 'AI / LLMs'],
  wantsToLearn: ['Growth marketing', 'SEO'],
  built: [],
  lookingFor: ['Co-founder', 'Coffee chats', 'Feedback'],
};
