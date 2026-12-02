import Link from "next/link";
import { Suspense } from "react";
import { format, isToday } from "date-fns";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Building,
  Calendar,
  CheckCircle2,
  ClipboardList,
  FileText,
  GraduationCap,
  Inbox,
  Layers,
  Plus,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { requirePageAuth } from "@/lib/permissions/roles";
import {
  getBatches,
  getClassrooms,
  getEnrollments,
  getProfessorsWithDetails,
  getSemesters,
  getStudentsWithDetails,
  getSubjectsForRole,
} from "@/features/academic/services/academic.service";
import { getLecturesForRole } from "@/features/timetable/services/lecture.service";
import { getAssignmentsForRole } from "@/features/assignments/services/assignment.service";
import { getSubmissionsForRole } from "@/features/assignments/services/submission.service";
import { getStudentAttendanceReport } from "@/features/attendance/services/attendance.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingState } from "@/components/shared/loading-state";

async function AdminOverview() {
  const [
    batches,
    semesters,
    subjects,
    classrooms,
    students,
    professors,
    enrollments,
  ] = await Promise.all([
    getBatches(),
    getSemesters(),
    getSubjectsForRole({
      id: "",
      full_name: "",
      email: "",
      role: "admin",
      batch_id: null,
      semester_id: null,
      created_at: "",
    }),
    getClassrooms(),
    getStudentsWithDetails(),
    getProfessorsWithDetails(),
    getEnrollments(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Overview"
        description="Institution-wide academic operations for Smart College."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/timetable"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Calendar className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Schedule Lecture
            </Link>
            <Link
              href="/batches"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Manage Batches
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard title="Batches" value={batches.length} icon={Layers} tone="indigo" />
        <StatCard
          title="Semesters"
          value={semesters.length}
          icon={Calendar}
          tone="slate"
        />
        <StatCard
          title="Subjects"
          value={subjects.length}
          icon={BookOpen}
          tone="emerald"
        />
        <StatCard
          title="Professors"
          value={professors.length}
          icon={UserCheck}
          tone="indigo"
        />
        <StatCard
          title="Students"
          value={students.length}
          icon={GraduationCap}
          tone="amber"
        />
        <StatCard
          title="Classrooms"
          value={classrooms.length}
          icon={Building}
          tone="slate"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Academic Workflow Setup</CardTitle>
            <Badge variant="outline">{enrollments.length} Enrollments</Badge>
          </CardHeader>
          <CardContent className="grid gap-2.5 sm:grid-cols-2">
            {[
              { label: "1. Batches & Semesters", href: "/batches", icon: Layers },
              { label: "2. Classrooms", href: "/classrooms", icon: Building },
              { label: "3. Professors", href: "/professors", icon: UserCheck },
              { label: "4. Subjects", href: "/subjects", icon: BookOpen },
              { label: "5. Students", href: "/students", icon: GraduationCap },
              { label: "6. Enrollments", href: "/enrollments", icon: ClipboardList },
              { label: "7. Lecture Scheduling", href: "/timetable", icon: Calendar },
            ].map((step) => (
              <Link
                key={step.href}
                href={step.href}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:border-indigo-200 hover:bg-indigo-50/40 dark:border-slate-800 dark:text-slate-200 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/40"
              >
                <span className="flex items-center gap-2">
                  <step.icon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  {step.label}
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Subjects &amp; Faculty Coverage</CardTitle>
            <Link
              href="/subjects"
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {subjects.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No subjects created yet. Visit Batches &amp; Subjects or Settings
                to seed demo data.
              </p>
            ) : (
              subjects.slice(0, 5).map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm dark:border-slate-800"
                >
                  <div>
                    <span className="font-semibold text-indigo-700 dark:text-indigo-400">
                      {sub.subject_code}
                    </span>{" "}
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {sub.name}
                    </span>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {sub.professors.length > 0
                        ? sub.professors.map((p) => p.full_name).join(", ")
                        : "Unassigned"}
                    </p>
                  </div>
                  <Badge variant="secondary">
                    {sub.enrolled_count} student(s)
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

async function getCurrentTimeMs(): Promise<number> {
  return Date.now();
}

async function ProfessorDashboard({
  profile,
}: {
  profile: Awaited<ReturnType<typeof requirePageAuth>>;
}) {
  const [subjects, lectures, assignments, submissions, nowMs] =
    await Promise.all([
      getSubjectsForRole(profile),
      getLecturesForRole(profile),
      getAssignmentsForRole(profile),
      getSubmissionsForRole(profile),
      getCurrentTimeMs(),
    ]);

  const todaysLectures = lectures.filter(
    (l) => l.status === "scheduled" && isToday(new Date(l.starts_at))
  );
  const upcomingAssignments = assignments.filter(
    (a) => a.status === "published" && new Date(a.due_at).getTime() >= nowMs
  );
  const pendingSubmissions = submissions.filter(
    (s) => s.evaluated_at === null && s.marks === null
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${profile.full_name}`}
        description="Professor teaching workspace: lectures, assignments, evaluations, and attendance."
        actions={
          <>
            <Link
              href="/timetable"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Calendar className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              View Timetable
            </Link>
            <Link
              href="/assignments"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-3.5 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Create Assignment
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Assigned Subjects"
          value={subjects.length}
          icon={BookOpen}
          tone="indigo"
        />
        <StatCard
          title="Today's Lectures"
          value={todaysLectures.length}
          icon={Calendar}
          tone="emerald"
        />
        <StatCard
          title="Active Assignments"
          value={upcomingAssignments.length}
          icon={FileText}
          tone="slate"
        />
        <StatCard
          title="Pending Evaluations"
          value={pendingSubmissions.length}
          icon={Inbox}
          tone={pendingSubmissions.length > 0 ? "amber" : "emerald"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Today&apos;s Scheduled Lectures</CardTitle>
            <Link
              href="/attendance"
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Mark Attendance
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {todaysLectures.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No lectures scheduled for today.
              </p>
            ) : (
              todaysLectures.map((lec) => (
                <div
                  key={lec.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3.5 py-2.5 text-sm dark:border-slate-800"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {lec.subject?.subject_code} — {lec.subject?.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {format(new Date(lec.starts_at), "hh:mm a")} –{" "}
                      {format(new Date(lec.ends_at), "hh:mm a")} •{" "}
                      {lec.classroom?.name}
                    </p>
                  </div>
                  <Badge
                    variant={lec.attendance_finalized ? "success" : "warning"}
                  >
                    {lec.attendance_finalized ? "Attendance Done" : "Pending"}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Pending Student Submissions</CardTitle>
            <Link
              href="/submissions"
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Evaluate All
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {pendingSubmissions.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                All received submissions have been evaluated.
              </p>
            ) : (
              pendingSubmissions.slice(0, 5).map((sub) => (
                <Link
                  key={sub.id}
                  href={`/assignments/${sub.assignment_id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3.5 py-2.5 text-sm hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {sub.student?.full_name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {sub.assignment?.subject_code} — {sub.assignment?.title}
                    </p>
                  </div>
                  <StatusBadge status="submitted" label="Needs Grading" />
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

async function StudentDashboard({
  profile,
}: {
  profile: Awaited<ReturnType<typeof requirePageAuth>>;
}) {
  const [subjects, lectures, assignments, attendance, nowMs] =
    await Promise.all([
      getSubjectsForRole(profile),
      getLecturesForRole(profile),
      getAssignmentsForRole(profile),
      getStudentAttendanceReport(profile.id),
      getCurrentTimeMs(),
    ]);

  const todaysLectures = lectures.filter(
    (l) => l.status === "scheduled" && isToday(new Date(l.starts_at))
  );
  const upcomingAssignments = assignments.filter(
    (a) => new Date(a.due_at).getTime() >= nowMs
  );
  const pendingSubmissions = assignments.filter(
    (a) => !a.my_submission && new Date(a.due_at).getTime() >= nowMs
  );
  const evaluatedSubmissions = assignments
    .filter((a) => a.my_submission?.evaluated_at)
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${profile.full_name}`}
        description="Your academic timetable, assignments, evaluations, and attendance progress."
      />

      {attendance.below_threshold && attendance.overall_percentage !== null && (
        <Alert variant="destructive">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              Attendance Alert: Your overall attendance is{" "}
              <strong>{attendance.overall_percentage}%</strong>, below the 75%
              requirement.
            </p>
            <Link
              href="/attendance/recovery"
              className="text-xs font-semibold underline"
            >
              Open 75% Recovery Planner
            </Link>
          </div>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Enrolled Subjects"
          value={subjects.length}
          icon={BookOpen}
          tone="indigo"
        />
        <StatCard
          title="Today's Lectures"
          value={todaysLectures.length}
          icon={Calendar}
          tone="slate"
        />
        <StatCard
          title="Pending Submissions"
          value={pendingSubmissions.length}
          subtitle={`${upcomingAssignments.length} active assignment(s)`}
          icon={FileText}
          tone={pendingSubmissions.length > 0 ? "amber" : "emerald"}
        />
        <StatCard
          title="Overall Attendance"
          value={
            attendance.overall_percentage !== null
              ? `${attendance.overall_percentage}%`
              : "N/A"
          }
          subtitle={`${attendance.overall_attended}/${attendance.overall_conducted} lectures`}
          icon={TrendingUp}
          tone={attendance.below_threshold ? "rose" : "emerald"}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Today&apos;s Classes</CardTitle>
            <Link
              href="/timetable"
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Weekly Timetable
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {todaysLectures.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No classes scheduled for today.
              </p>
            ) : (
              todaysLectures.map((lec) => (
                <div
                  key={lec.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 px-3.5 py-2.5 text-sm dark:border-slate-800"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {lec.subject?.subject_code} — {lec.subject?.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {format(new Date(lec.starts_at), "hh:mm a")} –{" "}
                      {format(new Date(lec.ends_at), "hh:mm a")} •{" "}
                      {lec.classroom?.name} • {lec.professor?.full_name}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Academic Activity</CardTitle>
            <Link
              href="/assignments"
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              All Assignments
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {pendingSubmissions.length === 0 &&
            evaluatedSubmissions.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No recent assignments or evaluations yet.
              </p>
            ) : (
              <>
                {pendingSubmissions.slice(0, 3).map((a) => (
                  <Link
                    key={a.id}
                    href={`/assignments/${a.id}`}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3.5 py-2.5 text-sm hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{a.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {a.subject?.subject_code} • Due{" "}
                        {format(new Date(a.due_at), "MMM d, hh:mm a")}
                      </p>
                    </div>
                    <StatusBadge status="pending" />
                  </Link>
                ))}
                {evaluatedSubmissions.map((a) => (
                  <Link
                    key={a.id}
                    href={`/assignments/${a.id}`}
                    className="flex items-center justify-between rounded-lg border border-slate-100 px-3.5 py-2.5 text-sm hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{a.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Scored {a.my_submission?.marks} / {a.max_marks}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status="evaluated" />
                  </Link>
                ))}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

async function DashboardContent() {
  const profile = await requirePageAuth();
  if (profile.role === "admin") {
    return <AdminOverview />;
  }
  if (profile.role === "professor") {
    return <ProfessorDashboard profile={profile} />;
  }
  return <StudentDashboard profile={profile} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<LoadingState rows={5} />}>
      <DashboardContent />
    </Suspense>
  );
}
