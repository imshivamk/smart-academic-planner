"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createAdminClient,
  createClient,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import {
  bootstrapAdminSchema,
  loginSchema,
  signupSchema,
  type BootstrapAdminInput,
  type LoginInput,
  type SignupInput,
} from "@/features/auth/schemas/auth.schema";

export type ActionResult<T = undefined> =
  | { success: true; data?: T; message?: string }
  | { success: false; error: string };

export async function loginAction(input: LoginInput): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      error:
        "Supabase environment variables are missing. Please configure .env.local first.",
    };
  }

  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid login credentials.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return {
      success: false,
      error: error?.message ?? "Invalid email or password.",
    };
  }

  // Verify that the user has a profile row
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    return {
      success: false,
      error:
        "Your account does not have an academic profile yet. Ask an administrator to provision your profile.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

/**
 * Public self-registration creates ONLY a student account.
 * Role is never accepted from the client and is enforced by both this action
 * and the database trigger on auth.users.
 */
export async function signupAction(input: SignupInput): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      error:
        "Supabase environment variables are missing. Please configure .env.local first.",
    };
  }

  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid sign-up details.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
      },
      emailRedirectTo: `${
        process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
      }/auth/callback`,
    },
  });

  if (error) {
    return {
      success: false,
      error: error.message,
    };
  }

  if (!data.session) {
    return {
      success: true,
      message:
        "Account created! Check your email to confirm your address (or disable email confirmation in Supabase Auth settings for instant demo login).",
    };
  }

  // Make sure the DB trigger created the profile (i.e. migrations were applied).
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", data.user?.id ?? "")
    .maybeSingle();

  if (!profile) {
    await supabase.auth.signOut();
    return {
      success: false,
      error:
        "Account was created but no profile row exists. Apply the SQL migrations (including the on_auth_user_created trigger) in Supabase, then try again.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}

/**
 * One-time secure admin bootstrap: permitted ONLY when zero admin profiles exist
 * in the database and SUPABASE_SERVICE_ROLE_KEY is configured on the server.
 */
export async function bootstrapFirstAdminAction(
  input: BootstrapAdminInput
): Promise<ActionResult> {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return {
      success: false,
      error:
        "Supabase URL, Anon Key, and Service Role Key must be configured in .env.local.",
    };
  }

  const parsed = bootstrapAdminSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid admin details.",
    };
  }

  const adminClient = createAdminClient();
  const { count, error: countError } = await adminClient
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");

  if (countError) {
    return {
      success: false,
      error:
        "Could not check existing profiles. Ensure SQL migrations have been applied to Supabase.",
    };
  }

  if ((count ?? 0) > 0) {
    return {
      success: false,
      error:
        "Forbidden: An administrator account already exists. Sign in with your admin credentials.",
    };
  }

  const { data: created, error: createError } =
    await adminClient.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: { full_name: parsed.data.fullName },
      app_metadata: { role: "admin" },
    });

  if (createError || !created.user) {
    return {
      success: false,
      error: createError?.message ?? "Failed to create administrator account.",
    };
  }

  const { error: upsertError } = await adminClient.from("profiles").upsert({
    id: created.user.id,
    full_name: parsed.data.fullName,
    email: parsed.data.email,
    role: "admin",
  });

  if (upsertError) {
    return {
      success: false,
      error: `Auth user created, but failed to initialize profile: ${upsertError.message}`,
    };
  }

  // Sign in immediately as the newly bootstrapped admin
  const supabase = await createClient();
  await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
