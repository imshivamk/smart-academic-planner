import Link from "next/link";
import { format } from "date-fns";
import { AlertTriangle, Bell, CheckCircle2, Info } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import type { AcademicNotification } from "@/features/notifications/models/notification.model";

export function NotificationList({
  notifications,
}: {
  notifications: AcademicNotification[];
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Academic Notifications"
        description="Real-time alerts derived from your deadlines, evaluations, lectures, and attendance."
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Important academic updates, deadlines, and attendance warnings will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const Icon =
              n.type === "warning"
                ? AlertTriangle
                : n.type === "success"
                  ? CheckCircle2
                  : Info;
            const tone =
              n.type === "warning"
                ? "text-amber-600 bg-amber-50"
                : n.type === "success"
                  ? "text-emerald-600 bg-emerald-50"
                  : "text-indigo-600 bg-indigo-50";

            return (
              <Link key={n.id} href={n.href} className="block">
                <Card className="transition-colors hover:border-indigo-200 dark:hover:border-indigo-800">
                  <CardContent className="flex items-start gap-3.5 p-4">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {n.title}
                        </p>
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          {format(new Date(n.timestamp), "MMM d, hh:mm a")}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
