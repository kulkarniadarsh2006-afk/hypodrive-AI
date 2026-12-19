/**
 * Supabase Configuration Check
 * ---------------------------
 * When NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are configured,
 * deployments can connect directly to Supabase PostgreSQL + Auth using the schema
 * in supabase/migrations/001_hypodrive_schema.sql.
 *
 * When unset (local hackathon demo mode), HypoDrive AI automatically operates on
 * its server-side persistent local database with scrypt auth and HMAC sessions.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getBackendModeLabel(): string {
  return isSupabaseConfigured()
    ? "Supabase PostgreSQL & Auth"
    : "Local Persistent Server DB (Supabase-compatible schema ready)";
}
