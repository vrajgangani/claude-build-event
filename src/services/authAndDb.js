import { createClient } from '@supabase/supabase-js';
import { INITIAL_HACKERS } from '../data/mockHackers';

const STORAGE_KEY_HACKERS = 'argon_indieworld_hackers_v1';
const STORAGE_KEY_USER = 'argon_indieworld_current_user_v1';
const STORAGE_KEY_CREDS = 'argon_indieworld_runtime_creds_v1';

const getEnvValue = (key) => {
  const env = typeof import.meta !== 'undefined' ? import.meta.env ?? {} : {};
  return env[key] || '';
};

const getWindowOrigin = () => {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'http://localhost:5173';
};

const safeStorage = {
  getItem(key) {
    if (typeof localStorage === 'undefined') return null;
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  },
  setItem(key, value) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      // ignore storage errors
    }
  },
  removeItem(key) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.removeItem(key);
    } catch (e) {
      // ignore storage errors
    }
  },
};

// Read credentials from Vite .env first, or runtime localStorage override
export function getRuntimeCredentials() {
  let saved = {};
  try {
    const raw = safeStorage.getItem(STORAGE_KEY_CREDS);
    if (raw) saved = JSON.parse(raw);
  } catch (e) {
    // ignore storage errors
  }

  return {
    supabaseUrl: getEnvValue('VITE_SUPABASE_URL') || saved.supabaseUrl || '',
    supabaseAnonKey:
      getEnvValue('VITE_SUPABASE_ANON_KEY') || saved.supabaseAnonKey || '',
    xClientId: getEnvValue('VITE_X_CLIENT_ID') || saved.xClientId || '',
    xRedirectUri:
      getEnvValue('VITE_X_REDIRECT_URI') ||
      saved.xRedirectUri ||
      getWindowOrigin(),
  };
}

export function saveRuntimeCredentials(creds) {
  safeStorage.setItem(STORAGE_KEY_CREDS, JSON.stringify(creds));
  supabaseInstance = null;
}

export function isSupabaseConfigured() {
  const { supabaseUrl, supabaseAnonKey } = getRuntimeCredentials();
  return (
    Boolean(supabaseUrl && supabaseAnonKey) &&
    !supabaseUrl.includes('your-project-id') &&
    supabaseUrl.startsWith('http')
  );
}

export function isXOAuthConfigured() {
  const { xClientId } = getRuntimeCredentials();
  return Boolean(xClientId) && !xClientId.includes('your-x-oauth2');
}

let supabaseInstance = null;

export function getSupabaseClient() {
  if (!isSupabaseConfigured()) return null;
  if (!supabaseInstance) {
    const { supabaseUrl, supabaseAnonKey } = getRuntimeCredentials();
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return supabaseInstance;
}

// Extract normalized X profile from a Supabase Auth user object
export function extractXProfileFromSupabaseUser(user) {
  if (!user) return null;
  const meta = user.user_metadata || {};
  const rawHandle =
    meta.user_name ||
    meta.preferred_username ||
    meta.screen_name ||
    (user.email ? user.email.split('@')[0] : 'indie_founder');
  const cleanHandle = rawHandle.replace(/^@/, '');

  return {
    authUserId: user.id,
    username: cleanHandle,
    xHandle: `@${cleanHandle}`,
    xUrl: `https://x.com/${cleanHandle}`,
    name: meta.full_name || meta.name || cleanHandle,
    avatar:
      meta.avatar_url ||
      meta.picture ||
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&auto=format&fit=crop&q=80',
  };
}

// Fetch all indie hackers (merges Supabase if configured, otherwise localStorage + seed)
export async function fetchHackers() {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('indie_hackers')
        .select('*')
        .order('upvotes', { ascending: false });
      if (!error && data && data.length > 0) {
        // Merge with INITIAL_HACKERS so the globe stays vibrant alongside real database rows
        const dbIds = new Set(data.map((d) => d.id));
        const dbHandles = new Set(data.map((d) => d.xHandle?.toLowerCase()));
        const merged = [
          ...data,
          ...INITIAL_HACKERS.filter(
            (seed) =>
              !dbIds.has(seed.id) && !dbHandles.has(seed.xHandle?.toLowerCase())
          ),
        ];
        return merged;
      }
    } catch (err) {
      console.warn('Supabase fetch fallback to local store:', err);
    }
  }

  try {
    const raw = safeStorage.getItem(STORAGE_KEY_HACKERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    // ignore
  }

  safeStorage.setItem(STORAGE_KEY_HACKERS, JSON.stringify(INITIAL_HACKERS));
  return INITIAL_HACKERS;
}

export async function saveHackerCabin(newHacker) {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { error } = await supabase.from('indie_hackers').upsert([newHacker]);
      if (error) {
        console.warn('Supabase table upsert note:', error.message);
      }
    } catch (err) {
      console.warn('Supabase upsert fallback to localStorage:', err);
    }
  }

  const current = await fetchHackers();
  const existsIdx = current.findIndex(
    (h) => h.id === newHacker.id || h.xHandle === newHacker.xHandle
  );
  let updated;
  if (existsIdx >= 0) {
    updated = [...current];
    updated[existsIdx] = newHacker;
  } else {
    updated = [newHacker, ...current];
  }
  safeStorage.setItem(STORAGE_KEY_HACKERS, JSON.stringify(updated));
  safeStorage.setItem(STORAGE_KEY_USER, JSON.stringify(newHacker));
  return updated;
}

export function getCurrentUser() {
  try {
    const raw = safeStorage.getItem(STORAGE_KEY_USER);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function clearCurrentUser() {
  safeStorage.removeItem(STORAGE_KEY_USER);
}

/**
 * Trigger X.com OAuth 2.0 Login via Supabase Auth
 * IMPORTANT: Supabase uses `provider: 'x'` for X / Twitter (OAuth 2.0),
 * whereas `provider: 'twitter'` hits the deprecated OAuth 1.0a endpoint!
 */
export async function signInWithXAccount(handleOverride = '') {
  const supabase = getSupabaseClient();
  const redirectTo = getWindowOrigin();

  if (supabase) {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'x',
      options: {
        redirectTo,
      },
    });
    if (!error && data?.url) {
      if (typeof window !== 'undefined') {
        window.location.href = data.url;
      }
      return { redirected: true };
    }
    if (error) {
      console.warn('Supabase X OAuth warning:', error.message);
    }
  }

  // Fallback profile resolution if offline or testing without redirect
  const cleanHandle =
    (handleOverride || 'indie_founder').replace(/^@/, '').trim() ||
    'indie_founder';
  return {
    redirected: false,
    profile: {
      username: cleanHandle,
      xHandle: `@${cleanHandle}`,
      xUrl: `https://x.com/${cleanHandle}`,
      name: cleanHandle
        .split(/[._-]/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' '),
      avatar:
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&auto=format&fit=crop&q=80',
    },
  };
}

export const SUPABASE_SQL_SCHEMA = `-- Run this in your Supabase SQL Editor to enable live cloud persistence:
create table if not exists public.indie_hackers (
  id text primary key,
  username text not null,
  name text not null,
  "xHandle" text not null,
  "xUrl" text,
  avatar text,
  city text not null,
  country text not null,
  lat double precision not null,
  lng double precision not null,
  "saasName" text not null,
  "saasUrl" text not null,
  "oneLiner" text not null,
  "targetAudience" text,
  category text default 'SaaS',
  "logoText" text,
  "logoBg" text default '#141414',
  "logoFg" text default '#ffffff',
  "mrrBracket" text default 'Launched',
  "verifiedMrr" boolean default false,
  featured boolean default false,
  "codingNow" boolean default true,
  upvotes integer default 1,
  "cabinStyle" text default 'glass-loft',
  "deskRig" text default 'dual-studio',
  "techStack" jsonb default '[]'::jsonb,
  "lookingFor" text,
  "deskAccessories" jsonb default '[]'::jsonb,
  guestbook jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

alter table public.indie_hackers enable row level security;
create policy "Public read access" on public.indie_hackers for select using (true);
create policy "Public insert/update for demo" on public.indie_hackers for all using (true);`;
