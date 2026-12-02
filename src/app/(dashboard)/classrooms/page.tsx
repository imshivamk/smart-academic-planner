import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import { getClassrooms } from "@/features/academic/services/academic.service";
import { ClassroomsClient } from "@/features/academic/components/classroom-form";
import { LoadingState } from "@/components/shared/loading-state";

async function ClassroomsContent() {
  await requirePageAuth(["admin"]);
  const classrooms = await getClassrooms();
  return <ClassroomsClient classrooms={classrooms} />;
}

export default function ClassroomsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ClassroomsContent />
    </Suspense>
  );
}
