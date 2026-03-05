import Link from "next/link";
import { Chrome } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LiveSessionPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center space-y-6">
        <Chrome className="h-12 w-12 text-primary mx-auto" />
        <h1 className="text-lg font-semibold">Use the Chrome Extension</h1>
        <p className="text-sm text-muted-foreground">
          Testing is carried out through the Latch Chrome extension. Accept a job
          via Telegram, then click the session link to open the target website
          with the extension active.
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
  );
}
