import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import { getAcademicNotifications } from "@/features/notifications/services/notification.service";
import { NotificationList } from "@/features/notifications/components/notification-list";
import { LoadingState } from "@/components/shared/loading-state";

async function NotificationsContent() {
  const profile = await requirePageAuth(["admin", "professor", "student"]);
  const notifications = await getAcademicNotifications(profile);
  return <NotificationList notifications={notifications} />;
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <NotificationsContent />
    </Suspense>
  );
}
