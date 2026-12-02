import {
  createAdminClient,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

/**
 * Checks whether any admin profile exists yet. Used only to guard the
 * one-time initial admin bootstrap workflow when setting up a fresh database.
 */
export async function hasExistingAdmin(): Promise<boolean> {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return true;
  }

  try {
    const admin = createAdminClient();
    const { count, error } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");

    if (error) {
      return true;
    }

    return (count ?? 0) > 0;
  } catch {
    return true;
  }
}
