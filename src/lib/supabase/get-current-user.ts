import { createClient } from "@/lib/supabase/server";

export async function getCurrentUser() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  if (!configured) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url")
    .eq("id", user.id)
    .single();

  const fullName = profile?.full_name || (user.user_metadata?.full_name as string | undefined);
  const displayName = fullName || user.email?.split("@")[0] || "there";
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "U";

  return {
    email: user.email ?? "",
    fullName: displayName,
    initials,
    avatarUrl: profile?.avatar_url ?? null,
  };
}
