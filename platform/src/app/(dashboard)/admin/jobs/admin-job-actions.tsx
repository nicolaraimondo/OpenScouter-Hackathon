"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FileText, Loader2 } from "lucide-react";

export function AdminJobActions({
  jobId,
  hasCompletedSessions,
}: {
  jobId: string;
  hasCompletedSessions: boolean;
}) {
  const router = useRouter();
  const [generating, setGenerating] = useState(false);

  const generateReport = async () => {
    setGenerating(true);
    try {
      const res = await fetch(`/api/reports/job/${jobId}`, { method: "POST" });
      const data = await res.json();

      if (!res.ok) {
        alert(data.error || "Failed to generate report");
        return;
      }

      router.push(`/reports/job/${data.report.id}`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={!hasCompletedSessions || generating}
      onClick={generateReport}
      title={
        hasCompletedSessions
          ? "Generate aggregated report"
          : "No completed sessions yet"
      }
    >
      {generating ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <FileText className="h-4 w-4" />
      )}
    </Button>
  );
}
