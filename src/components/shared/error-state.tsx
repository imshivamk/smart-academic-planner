import { AlertTriangle } from "lucide-react";
import { Alert } from "@/components/ui/alert";

export function ErrorState({
  title = "Unable to load data",
  message,
}: {
  title?: string;
  message: string;
}) {
  return (
    <Alert variant="destructive">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-red-700">{message}</p>
      </div>
    </Alert>
  );
}
