import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requirePageAuth } from "@/lib/permissions/roles";
import { LoadingState } from "@/components/shared/loading-state";

async function UsersRedirect(): Promise<React.ReactNode> {
  await requirePageAuth(["admin"]);
  redirect("/students");
  return null;
}

export default function UsersPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <UsersRedirect />
    </Suspense>
  );
}
