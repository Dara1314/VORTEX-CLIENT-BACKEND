'use strict';

/**
 * Supabase configuration & lightweight REST helper for VORTEX CLIENT backend.
 */
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://crqulmllfcjkguzptjer.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_Og0vP5Sd4k7S8MT35nYy8Q_Gm7SHcQF';
const SUPABASE_SECRET_KEY =
  process.env.SUPABASE_SECRET_KEY || 'sb_secret_3oZnAsDFWg8-jgOhL5MVnw_lLXnCoYq';
const SUPABASE_JWKS_URL =
  process.env.SUPABASE_JWKS_URL || 'https://crqulmllfcjkguzptjer.supabase.co/auth/v1/.well-known/jwks.json';

async function supabaseRequest(path, options = {}) {
  const url = `${SUPABASE_URL}/rest/v1/${path.replace(/^\/+/, '')}`;
  const headers = {
    apikey: SUPABASE_SECRET_KEY,
    Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Supabase ${res.status}: ${text}`);
  }
  return res.status === 204 ? null : res.json();
}

module.exports = {
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY,
  SUPABASE_JWKS_URL,
  supabaseRequest,
};
