import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import {
  getBatches,
  getSemesters,
} from "@/features/academic/services/academic.service";
import { BatchesClient } from "@/features/academic/components/batches-client";
import { LoadingState } from "@/components/shared/loading-state";

async function BatchesContent() {
  await requirePageAuth(["admin"]);
  const [batches, semesters] = await Promise.all([
    getBatches(),
    getSemesters(),
  ]);
  return <BatchesClient batches={batches} semesters={semesters} />;
}

export default function BatchesPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <BatchesContent />
    </Suspense>
  );
}
