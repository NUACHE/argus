export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function describeUnexpectedError(err: unknown) {
  if (!isSupabaseConfigured()) {
    return "This isn't connected yet — add your Supabase project keys to .env.local (and restart the dev server) to enable it.";
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return "Something went wrong. Please try again.";
}
