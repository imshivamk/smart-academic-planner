import Link from "next/link";
import { format } from "date-fns";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  CheckSquare,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import type { StudentAttendanceReport } from "@/features/attendance/models/attendance.model";

export function AttendanceSummary({
  report,
}: {
  report: StudentAttendanceReport;
}) {
  const belowSubjects = report.subjects.filter((s) => s.below_threshold);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        description="Calculated strictly from scheduled lectures with finalized attendance."
        actions={
          <Link
            href="/attendance/recovery"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Calculator className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            75% Recovery Planner
          </Link>
        }
      />

      {(report.below_threshold || belowSubjects.length > 0) && (
        <Alert variant="destructive">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
          <div>
            <p className="font-semibold">
              Attendance Warning: Below 75% Requirement
            </p>
            <p className="mt-1 text-xs text-red-800 dark:text-red-300">
              {report.below_threshold
                ? `Your overall attendance is ${report.overall_percentage}%, which is below the 75% institutional minimum. `
                : ""}
              {belowSubjects.length > 0
                ? `Attention needed in: ${belowSubjects
                    .map((s) => `${s.subject_code} (${s.percentage}%)`)
                    .join(", ")}.`
                : ""}
            </p>
          </div>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Overall Attendance"
          value={
            report.overall_percentage !== null
              ? `${report.overall_percentage}%`
              : "N/A"
          }
          subtitle="Threshold: 75% minimum"
          icon={TrendingUp}
          tone={report.below_threshold ? "rose" : "indigo"}
        />
        <StatCard
          title="Classes Conducted"
          value={report.overall_conducted}
          subtitle="Finalized scheduled lectures"
          icon={CheckSquare}
          tone="slate"
        />
        <StatCard
          title="Classes Attended"
          value={report.overall_attended}
          subtitle={`${Math.max(
            0,
            report.overall_conducted - report.overall_attended
          )} absent`}
          icon={CheckCircle2}
          tone="emerald"
        />
      </div>

      {report.subjects.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No enrolled subjects"
          description="Subject-wise attendance statistics will appear here once you are enrolled in subjects."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Subject-wise Attendance</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3 text-left font-semibold">
                        Subject
                      </th>
                      <th className="px-4 py-3 text-right font-semibold">
                        Conducted
                      </th>
                      <th className="px-4 py-3 text-right font-semibold">
                        Attended
                      </th>
                      <th className="px-4 py-3 text-right font-semibold">
                        Percentage
                      </th>
                      <th className="px-5 py-3 text-right font-semibold">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {report.subjects.map((sub) => (
                      <tr key={sub.subject_id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <Badge>{sub.subject_code}</Badge>
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {sub.subject_name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right text-slate-700 dark:text-slate-300">
                          {sub.classes_conducted}
                        </td>
                        <td className="px-4 py-3.5 text-right font-medium text-slate-900 dark:text-slate-100">
                          {sub.classes_attended}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold">
                          {sub.percentage !== null ? `${sub.percentage}%` : "—"}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {sub.percentage === null ? (
                            <Badge variant="secondary">No classes yet</Badge>
                          ) : (
                            <StatusBadge
                              status={sub.below_threshold ? "warning" : "good"}
                            />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Attendance Log</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {report.recent_records.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No finalized lecture attendance recorded yet.
                </p>
              ) : (
                report.recent_records.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-800">
                        {rec.subject_code} • {rec.subject_name}
                      </p>
                      <p className="text-slate-500">
                        {format(new Date(rec.starts_at), "MMM d, hh:mm a")}
                      </p>
                    </div>
                    <StatusBadge status={rec.status} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
