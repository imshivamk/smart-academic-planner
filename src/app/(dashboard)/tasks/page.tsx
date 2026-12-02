import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import { getAcademicNotifications } from "@/features/notifications/services/notification.service";
import { NotificationList } from "@/features/notifications/components/notification-list";
import { LoadingState } from "@/components/shared/loading-state";

async function TasksContent() {
  const profile = await requirePageAuth(["admin", "professor", "student"]);
  const items = await getAcademicNotifications(profile);
  return <NotificationList notifications={items} />;
}

export default function TasksPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <TasksContent />
    </Suspense>
  );
}
