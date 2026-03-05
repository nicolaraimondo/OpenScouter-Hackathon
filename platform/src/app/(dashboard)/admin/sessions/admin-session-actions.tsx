"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { RefreshCw, Loader2 } from "lucide-react";

export function AdminSessionActions({
  sessionId,
  status,
  hasReport,
}: {
  sessionId: string;
  status: string;
  hasReport: boolean;
}) {
  const router = useRouter();
  const [reanalysing, setReanalysing] = useState(false);

  const reanalyse = async () => {
    setReanalysing(true);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/analyze`, {
        method: "POST",
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to re-analyse");
        return;
      }

      router.refresh();
    } finally {
      setReanalysing(false);
    }
  };

  if (status !== "completed") return null;

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={reanalysing}
      onClick={reanalyse}
      title={hasReport ? "Re-analyse session" : "Analyse session"}
    >
      {reanalysing ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <RefreshCw className="h-4 w-4" />
      )}
    </Button>
  );
}
