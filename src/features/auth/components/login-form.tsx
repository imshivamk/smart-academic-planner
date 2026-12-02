"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  GraduationCap,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import {
  bootstrapAdminSchema,
  loginSchema,
  signupSchema,
  type BootstrapAdminInput,
  type LoginInput,
  type SignupInput,
} from "@/features/auth/schemas/auth.schema";
import {
  bootstrapFirstAdminAction,
  loginAction,
  signupAction,
} from "@/features/auth/controllers/auth.controller";

interface LoginFormProps {
  supabaseConfigured: boolean;
  serviceRoleConfigured: boolean;
  needsAdminBootstrap: boolean;
}

export function LoginForm({
  supabaseConfigured,
  serviceRoleConfigured,
  needsAdminBootstrap,
}: LoginFormProps) {
  const [mode, setMode] = React.useState<"login" | "signup" | "bootstrap">(
    "login"
  );
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [serverSuccess, setServerSuccess] = React.useState<string | null>(null);

  const loginForm = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const signupForm = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });

  const bootstrapForm = useForm<BootstrapAdminInput>({
    resolver: zodResolver(bootstrapAdminSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });

  const switchMode = (nextMode: "login" | "signup" | "bootstrap") => {
    setServerError(null);
    setServerSuccess(null);
    setMode(nextMode);
  };

  const onLoginSubmit = async (values: LoginInput) => {
    setServerError(null);
    setServerSuccess(null);
    const result = await loginAction(values);
    if (result && !result.success) {
      setServerError(result.error);
      toast.error(result.error);
    }
  };

  const onSignupSubmit = async (values: SignupInput) => {
    setServerError(null);
    setServerSuccess(null);
    const result = await signupAction(values);
    if (result && !result.success) {
      setServerError(result.error);
      toast.error(result.error);
    } else if (result?.success && result.message) {
      setServerSuccess(result.message);
      toast.success("Account created!");
      signupForm.reset();
    }
  };

  const onBootstrapSubmit = async (values: BootstrapAdminInput) => {
    setServerError(null);
    setServerSuccess(null);
    const result = await bootstrapFirstAdminAction(values);
    if (result && !result.success) {
      setServerError(result.error);
      toast.error(result.error);
    }
  };

  return (
    <div className="w-full max-w-md space-y-5">
      <div className="flex flex-col items-center text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
          <GraduationCap className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Smart Academics Planner
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Smart College Academic Operations &amp; Student Portal
        </p>
      </div>

      {!supabaseConfigured && (
        <Alert variant="warning">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div className="text-xs leading-relaxed">
            <p className="font-semibold">Supabase Not Configured</p>
            <p className="mt-1">
              Set <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
              and{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              in <code className="font-mono">.env.local</code>, apply the SQL
              migrations, and restart the dev server.
            </p>
          </div>
        </Alert>
      )}

      {serverError && (
        <Alert variant="destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <p className="text-sm">{serverError}</p>
        </Alert>
      )}

      {serverSuccess && (
        <Alert variant="success">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p className="text-sm">{serverSuccess}</p>
        </Alert>
      )}

      <Card>
        <CardHeader className="space-y-3">
          {mode !== "bootstrap" && (
            <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`rounded-md py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  mode === "login"
                    ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-slate-100"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={`rounded-md py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  mode === "signup"
                    ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-slate-100"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                }`}
              >
                Student Sign Up
              </button>
            </div>
          )}
          <div>
            <CardTitle>
              {mode === "login"
                ? "Sign in to your account"
                : mode === "signup"
                  ? "Create a Student Account"
                  : "Initialize First Administrator"}
            </CardTitle>
            <CardDescription className="mt-1">
              {mode === "login"
                ? "Enter your college email and password to access your role dashboard."
                : mode === "signup"
                  ? "Self-registration creates a student account. Professors and admins are provisioned by an administrator."
                  : "No administrator exists yet. Create the initial admin account for Smart College."}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {mode === "login" && (
            <form
              onSubmit={loginForm.handleSubmit(onLoginSubmit)}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@smartcollege.edu"
                    className="pl-9"
                    {...loginForm.register("email")}
                  />
                </div>
                {loginForm.formState.errors.email && (
                  <p className="text-xs text-red-600">
                    {loginForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    className="pl-9"
                    {...loginForm.register("password")}
                  />
                </div>
                {loginForm.formState.errors.password && (
                  <p className="text-xs text-red-600">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={
                  !supabaseConfigured || loginForm.formState.isSubmitting
                }
              >
                {loginForm.formState.isSubmitting ? "Signing in..." : "Sign In"}
              </Button>
            </form>
          )}

          {mode === "signup" && (
            <form
              onSubmit={signupForm.handleSubmit(onSignupSubmit)}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="signup-name">Full Name</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="signup-name"
                    placeholder="Aarav Mehta"
                    className="pl-9"
                    {...signupForm.register("fullName")}
                  />
                </div>
                {signupForm.formState.errors.fullName && (
                  <p className="text-xs text-red-600">
                    {signupForm.formState.errors.fullName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-email">College Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="aarav.student@smartcollege.edu"
                    className="pl-9"
                    {...signupForm.register("email")}
                  />
                </div>
                {signupForm.formState.errors.email && (
                  <p className="text-xs text-red-600">
                    {signupForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="signup-password"
                    type="password"
                    placeholder="Minimum 8 characters"
                    className="pl-9"
                    {...signupForm.register("password")}
                  />
                </div>
                {signupForm.formState.errors.password && (
                  <p className="text-xs text-red-600">
                    {signupForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={
                  !supabaseConfigured || signupForm.formState.isSubmitting
                }
              >
                {signupForm.formState.isSubmitting
                  ? "Creating Account..."
                  : "Create Student Account"}
              </Button>
            </form>
          )}

          {mode === "bootstrap" && (
            <form
              onSubmit={bootstrapForm.handleSubmit(onBootstrapSubmit)}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="bootstrap-name">Administrator Name</Label>
                <Input
                  id="bootstrap-name"
                  placeholder="Dr. Rajesh Kulkarni"
                  {...bootstrapForm.register("fullName")}
                />
                {bootstrapForm.formState.errors.fullName && (
                  <p className="text-xs text-red-600">
                    {bootstrapForm.formState.errors.fullName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bootstrap-email">Admin Email</Label>
                <Input
                  id="bootstrap-email"
                  type="email"
                  placeholder="admin@smartcollege.edu"
                  {...bootstrapForm.register("email")}
                />
                {bootstrapForm.formState.errors.email && (
                  <p className="text-xs text-red-600">
                    {bootstrapForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bootstrap-password">Password</Label>
                <Input
                  id="bootstrap-password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  {...bootstrapForm.register("password")}
                />
                {bootstrapForm.formState.errors.password && (
                  <p className="text-xs text-red-600">
                    {bootstrapForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={
                  !supabaseConfigured ||
                  !serviceRoleConfigured ||
                  bootstrapForm.formState.isSubmitting
                }
              >
                {bootstrapForm.formState.isSubmitting
                  ? "Creating Admin..."
                  : "Create Admin & Continue"}
              </Button>
            </form>
          )}

          {supabaseConfigured &&
            serviceRoleConfigured &&
            needsAdminBootstrap && (
              <div className="mt-4 border-t border-slate-100 pt-4 text-center dark:border-slate-800">
                {mode !== "bootstrap" ? (
                  <button
                    type="button"
                    onClick={() => switchMode("bootstrap")}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    First-time setup? Bootstrap initial Admin account
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Back to regular Sign In
                  </button>
                )}
              </div>
            )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
        <span>
          Protected by Supabase Auth &amp; PostgreSQL Row Level Security
        </span>
      </div>
    </div>
  );
}
