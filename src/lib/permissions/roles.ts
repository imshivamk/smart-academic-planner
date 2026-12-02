import { redirect } from "next/navigation";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";
import type { ProfileRow, UserRole } from "@/types/database.types";
export {
  ROLE_LABELS,
  ROLE_NAV_ITEMS,
  type NavItem,
} from "@/lib/permissions/nav";

export type { UserRole };

export function getRoleHomePath(): string {
  return "/dashboard";
}

/**
 * Fetches the currently authenticated user and their verified database profile.
 * Never trusts client-supplied identity or role values.
 */
export async function getCurrentProfile(): Promise<ProfileRow | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return null;
  }

  return profile;
}

/**
 * For Server Components / Pages: enforces authentication and optionally role membership.
 */
export async function requirePageAuth(
  allowedRoles?: UserRole[]
): Promise<ProfileRow> {
  if (!isSupabaseConfigured()) {
    redirect("/login?error=unconfigured");
  }

  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    redirect("/dashboard");
  }

  return profile;
}

/**
 * For Server Actions & Route Handlers: enforces verified session + allowed role.
 * Throws an explicit Error on unauthorized calls.
 */
export async function requireActionAuth(
  allowedRoles?: UserRole[]
): Promise<{
  profile: ProfileRow;
  supabase: Awaited<ReturnType<typeof createClient>>;
}> {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase is not configured. Please set environment variables in .env.local."
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Unauthorized: Please sign in to continue.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    throw new Error("Profile not found for authenticated user.");
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    throw new Error(
      `Forbidden: This action requires ${allowedRoles.join(" or ")} permissions.`
    );
  }

  return { profile, supabase };
}
