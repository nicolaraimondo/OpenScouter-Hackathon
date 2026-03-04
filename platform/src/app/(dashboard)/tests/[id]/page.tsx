import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, humanize, TEST_STATUS_VARIANT, cn } from "@/lib/utils";
import { MOCK_TESTS } from "@/lib/mock-data";

const STATUS_STEPS = ["recruiting", "in_progress", "analysis", "complete"] as const;
const STATUS_LABELS: Record<string, string> = {
  recruiting: "Recruiting",
  in_progress: "In Progress",
  analysis: "Analysis",
  complete: "Complete",
};

// Mock testers for the tester progress section
const MOCK_TESTER_LIST = [
  { name: "Tester A", ndCategories: ["adhd", "dyslexia"], status: "Completed" },
  { name: "Tester B", ndCategories: ["autism"], status: "In Progress" },
  { name: "Tester C", ndCategories: ["adhd"], status: "Accepted" },
  { name: "Tester D", ndCategories: ["dyscalculia", "dyspraxia"], status: "Matched" },
  { name: "Tester E", ndCategories: ["dyslexia", "autism"], status: "Matched" },
];

function getStatusIndex(status: string): number {
  const idx = STATUS_STEPS.indexOf(status as typeof STATUS_STEPS[number]);
  return idx >= 0 ? idx : 0;
}

function getTesterStatusColor(status: string): string {
  switch (status) {
    case "Completed":
      return "success";
    case "In Progress":
      return "warning";
    case "Accepted":
      return "default";
    case "Matched":
      return "outline";
    default:
      return "outline";
  }
}

export default async function TestDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const test = MOCK_TESTS.find((t) => t.id === params.id);

  if (!test) notFound();

  const currentStepIndex = getStatusIndex(test.status);
  const testers = MOCK_TESTER_LIST.slice(0, test.max_testers);

  // Estimate completion date: 7 days from created_at or deadline
  const estCompletion = test.deadline
    ? formatDate(test.deadline)
    : formatDate(new Date(new Date(test.created_at).getTime() + 7 * 24 * 60 * 60 * 1000));

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Badge variant={TEST_STATUS_VARIANT[test.status]}>
            {humanize(test.status)}
          </Badge>
          <span className="text-xs text-muted-foreground">
            Created {formatDate(test.created_at)}
          </span>
        </div>
        <h2 className="text-b2b-h2">{test.title}</h2>
      </div>

      {/* Status progression bar */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            {STATUS_STEPS.map((step, i) => {
              const isCompleted = i < currentStepIndex;
              const isCurrent = i === currentStepIndex;

              return (
                <div key={step} className="flex items-center flex-1 last:flex-none">
                  <div className="flex flex-col items-center gap-1.5">
                    <div
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                        isCompleted && "bg-primary text-primary-foreground",
                        isCurrent && "bg-primary text-primary-foreground ring-2 ring-primary/30 ring-offset-2 ring-offset-background",
                        !isCompleted && !isCurrent && "border border-border text-muted-foreground"
                      )}
                    >
                      {isCompleted ? (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        i + 1
                      )}
                    </div>
                    <span
                      className={cn(
                        "text-[11px] font-medium whitespace-nowrap",
                        isCurrent ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {STATUS_LABELS[step]}
                    </span>
                  </div>
                  {i < STATUS_STEPS.length - 1 && (
                    <div
                      className={cn(
                        "mx-2 h-px flex-1 min-w-[2rem]",
                        isCompleted ? "bg-primary" : "bg-border"
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xl font-bold text-primary">
              {test.testers_assigned}/{test.max_testers}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Testers Assigned
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xl font-bold">
              {test.testers_completed}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Sessions Completed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-xl font-bold">
              {estCompletion}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase mt-1">
              Est. Completion
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tester progress section */}
      <Card>
        <CardHeader>
          <CardTitle>Tester Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {testers.map((tester, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-2 border-b border-border last:border-0"
              >
                <div className="flex items-center gap-3">
                  {/* Avatar placeholder */}
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                    {tester.name.split(" ").map((n) => n[0]).join("")}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{tester.name}</p>
                    <div className="flex gap-1 mt-0.5">
                      {tester.ndCategories.map((cat) => (
                        <Badge
                          key={cat}
                          variant="outline"
                          className="text-[10px]"
                        >
                          {humanize(cat)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
                <Badge variant={getTesterStatusColor(tester.status) as "default" | "success" | "warning" | "outline"}>
                  {tester.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
