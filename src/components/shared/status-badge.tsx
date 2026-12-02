import { Badge } from "@/components/ui/badge";

type StatusKind =
  | "scheduled"
  | "cancelled"
  | "draft"
  | "published"
  | "present"
  | "absent"
  | "pending"
  | "submitted"
  | "evaluated"
  | "overdue"
  | "admin"
  | "professor"
  | "student"
  | "good"
  | "warning";

const STATUS_MAP: Record<
  StatusKind,
  {
    label: string;
    variant:
      | "default"
      | "secondary"
      | "success"
      | "warning"
      | "destructive"
      | "outline";
  }
> = {
  scheduled: { label: "Scheduled", variant: "default" },
  cancelled: { label: "Cancelled", variant: "destructive" },
  draft: { label: "Draft", variant: "secondary" },
  published: { label: "Published", variant: "success" },
  present: { label: "Present", variant: "success" },
  absent: { label: "Absent", variant: "destructive" },
  pending: { label: "Pending", variant: "warning" },
  submitted: { label: "Submitted", variant: "default" },
  evaluated: { label: "Evaluated", variant: "success" },
  overdue: { label: "Overdue", variant: "destructive" },
  admin: { label: "Admin", variant: "default" },
  professor: { label: "Professor", variant: "secondary" },
  student: { label: "Student", variant: "outline" },
  good: { label: "On Track", variant: "success" },
  warning: { label: "Below 75%", variant: "destructive" },
};

export function StatusBadge({
  status,
  label,
}: {
  status: StatusKind;
  label?: string;
}) {
  const cfg = STATUS_MAP[status] ?? {
    label: status,
    variant: "secondary" as const,
  };
  return <Badge variant={cfg.variant}>{label ?? cfg.label}</Badge>;
}
