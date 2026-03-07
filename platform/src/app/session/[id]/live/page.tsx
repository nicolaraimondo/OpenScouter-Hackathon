import Link from "next/link";
import { Chrome } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RealtimeNotes } from "@/components/session/realtime-notes";

interface LiveSessionPageProps {
  params: { id: string };
}

export default function LiveSessionPage({ params }: LiveSessionPageProps) {
  const sessionId = params.id;

  return (
    <main id="main-content" className="flex flex-col md:flex-row min-h-screen bg-background">
      {/* Left panel — instructions */}
      <div className="flex flex-1 items-center justify-center px-4">
        <div className="w-full max-w-md text-center space-y-6">
          <Chrome className="h-12 w-12 text-primary mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-semibold">Use the Chrome Extension</h1>
          <p className="text-sm text-muted-foreground">
            Testing is carried out through the Latch Chrome extension. Accept a
            job via Telegram, then click the session link to open the target
            website with the extension active.
          </p>
          <div className="flex flex-col gap-3">
            <Link href="/dashboard">
              <Button variant="outline" className="w-full">
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Right panel — real-time AI insights */}
      <div className="w-full md:w-80 border-t md:border-t-0 md:border-l border-border flex flex-col min-h-[50vh] md:min-h-0">
        <RealtimeNotes sessionId={sessionId} />
      </div>
    </main>
  );
}
