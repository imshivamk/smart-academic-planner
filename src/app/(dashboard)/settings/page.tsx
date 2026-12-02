import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import {
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { isCloudinaryConfigured } from "@/lib/cloudinary/cloudinary";
import { SettingsClient } from "@/features/academic/components/settings-client";
import { LoadingState } from "@/components/shared/loading-state";

async function SettingsContent() {
  await requirePageAuth(["admin"]);
  return (
    <SettingsClient
      supabaseConfigured={isSupabaseConfigured()}
      serviceRoleConfigured={isServiceRoleConfigured()}
      cloudinaryConfigured={isCloudinaryConfigured()}
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <SettingsContent />
    </Suspense>
  );
}
