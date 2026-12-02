export interface AcademicNotification {
  id: string;
  title: string;
  message: string;
  type: "warning" | "info" | "success";
  href: string;
  timestamp: string;
}
