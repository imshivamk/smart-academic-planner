"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Calculator } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { calculateAttendanceRecovery } from "@/features/attendance/services/recovery.service";
import type { SubjectAttendanceSummary } from "@/features/attendance/models/attendance.model";

export function RecoverySimulator({
  subjects,
}: {
  subjects: SubjectAttendanceSummary[];
}) {
  const [selectedSubjectId, setSelectedSubjectId] = React.useState(
    subjects[0]?.subject_id ?? ""
  );
  const [target, setTarget] = React.useState(75);
  const [extraAttend, setExtraAttend] = React.useState(0);
  const [extraMiss, setExtraMiss] = React.useState(0);

  const selected = subjects.find((s) => s.subject_id === selectedSubjectId);
  const baseAttended = selected?.classes_attended ?? 0;
  const baseConducted = selected?.classes_conducted ?? 0;

  const plan = calculateAttendanceRecovery(baseAttended, baseConducted, target);
  const simulatedConducted = baseConducted + extraAttend + extraMiss;
  const simulatedAttended = baseAttended + extraAttend;
  const simulatedPct =
    simulatedConducted > 0
      ? Math.round((simulatedAttended / simulatedConducted) * 1000) / 10
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Recovery Planner"
        description="Simulate upcoming lectures to stay above the 75% attendance requirement."
        actions={
          <Link
            href="/attendance"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Attendance
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-indigo-600" />
            Subject Projection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="rec-subj">Subject</Label>
              <Select
                id="rec-subj"
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
              >
                {subjects.map((s) => (
                  <option key={s.subject_id} value={s.subject_id}>
                    {s.subject_code} — {s.subject_name} (
                    {s.classes_attended}/{s.classes_conducted})
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-target">Target (%)</Label>
              <Input
                id="rec-target"
                type="number"
                min={50}
                max={95}
                value={target}
                onChange={(e) => setTarget(Number(e.target.value) || 75)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Current Percentage</Label>
              <div className="flex h-9 items-center">
                <Badge
                  variant={
                    plan.currentPercentage !== null &&
                    plan.currentPercentage < target
                      ? "destructive"
                      : "success"
                  }
                >
                  {plan.currentPercentage !== null
                    ? `${plan.currentPercentage}%`
                    : "No finalized classes"}
                </Badge>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rec-attend">Planned Lectures to Attend</Label>
              <Input
                id="rec-attend"
                type="number"
                min={0}
                max={100}
                value={extraAttend}
                onChange={(e) =>
                  setExtraAttend(Math.max(0, Number(e.target.value) || 0))
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-miss">Planned Lectures to Miss</Label>
              <Input
                id="rec-miss"
                type="number"
                min={0}
                max={100}
                value={extraMiss}
                onChange={(e) =>
                  setExtraMiss(Math.max(0, Number(e.target.value) || 0))
                }
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm dark:border-slate-800 dark:bg-slate-800/60">
            {plan.classesNeeded > 0 ? (
              <p className="font-medium text-red-700 dark:text-red-400">
                Attend the next <strong>{plan.classesNeeded}</strong>{" "}
                consecutive lecture(s) without missing to reach {target}%.
              </p>
            ) : baseConducted > 0 ? (
              <p className="font-medium text-emerald-700 dark:text-emerald-400">
                You are above {target}%. You can miss at most{" "}
                <strong>{plan.safeSkipsRemaining}</strong> upcoming lecture(s)
                while staying at or above {target}%.
              </p>
            ) : (
              <p className="text-slate-600 dark:text-slate-300">
                No finalized lectures have been conducted for this subject yet.
              </p>
            )}
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Projected attendance after simulation:{" "}
              <strong>
                {simulatedPct !== null
                  ? `${simulatedPct}% (${simulatedAttended}/${simulatedConducted})`
                  : "N/A"}
              </strong>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
