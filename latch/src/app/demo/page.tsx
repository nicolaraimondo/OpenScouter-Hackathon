"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/session/resizable";
import { formatDuration } from "@/lib/utils";
import {
  Briefcase,
  Video,
  FileText,
  ArrowRight,
  ArrowLeft,
  Shield,
  Users,
  Clock,
  Monitor,
  Camera,
  CameraOff,
  Mic,
  MicOff,
  Pause,
  Square,
  Play,
  CheckCircle,
  Circle,
  Bot,
  User,
  Send,
  Plus,
  AlertTriangle,
  AlertCircle,
  Info,
} from "lucide-react";

// ─── MOCK DATA ────────────────────────────────────────────────

const MOCK_JOBS = [
  {
    id: "job-1",
    title: "NHS Portal Accessibility Audit",
    description:
      "Test the patient booking flow on the NHS digital portal for screen reader compatibility, keyboard navigation, and cognitive load assessment.",
    org: "NHS Digital",
    pay: 45,
    maxTesters: 8,
    categories: ["ADHD", "Dyslexia", "Autism"],
    created: "2026-03-01",
  },
  {
    id: "job-2",
    title: "Barclays Mobile Banking Review",
    description:
      "Evaluate the new mobile banking app for accessibility with focus on colour contrast, touch target sizes, and error handling clarity.",
    org: "Barclays UK",
    pay: 55,
    maxTesters: 5,
    categories: ["Dyspraxia", "ADHD"],
    created: "2026-02-28",
  },
  {
    id: "job-3",
    title: "Gov.uk Form Usability Test",
    description:
      "Test the Universal Credit application form for cognitive accessibility, plain language usage, and step-by-step navigation flow.",
    org: "GDS",
    pay: 40,
    maxTesters: 10,
    categories: ["Dyslexia", "Autism", "Dyscalculia"],
    created: "2026-02-27",
  },
];

const MOCK_TASKS = [
  {
    title: "Navigate to the booking page",
    description: "Find and open the appointment booking section",
  },
  {
    title: "Fill in the registration form",
    description: "Complete all required fields in the patient form",
  },
  {
    title: "Select an appointment slot",
    description: "Choose an available date and time",
  },
  {
    title: "Complete the booking confirmation",
    description: "Review and submit the booking",
  },
  {
    title: "Check the confirmation email",
    description: "Verify the booking confirmation was received",
  },
];

const MOCK_AI_RESPONSES = [
  "I noticed you hesitated on the date picker. Was it difficult to understand which dates were available? The contrast between available and unavailable dates might be too low.",
  "Good catch — the form didn't provide clear error messages when you missed a field. I'll flag that as a WCAG 3.3.1 issue (Error Identification).",
  "The keyboard focus order seems logical so far. Let me know if you notice any focus traps or unexpected tab behaviour.",
  "I've noted that the loading spinner has no text alternative. Screen reader users wouldn't know the page is loading. That's a WCAG 1.1.1 issue.",
  "Great progress! You're halfway through the tasks. Take a break if you need one — there's no time pressure.",
];

const MOCK_REPORT = {
  title: "NHS Portal Accessibility Report",
  org: "NHS Digital",
  job: "NHS Portal Accessibility Audit",
  score: 62,
  summary:
    "The NHS booking portal has significant accessibility barriers that affect neurodivergent users. Key issues include poor colour contrast on interactive elements, missing error descriptions, and a complex multi-step flow without progress indication.",
  insights: [
    {
      severity: "critical",
      category: "Forms",
      wcag: "3.3.1",
      title: "Form errors not announced to screen readers",
      description:
        "When validation fails, error messages appear visually but are not programmatically associated with their fields. Screen reader users receive no feedback.",
      recommendation:
        "Use aria-describedby to link error messages to input fields and add role='alert' to error containers.",
    },
    {
      severity: "critical",
      category: "Navigation",
      wcag: "2.4.7",
      title: "Focus indicator missing on date picker",
      description:
        "The date selection calendar has no visible focus indicator. Keyboard users cannot tell which date is currently selected.",
      recommendation:
        "Add a high-contrast focus ring (minimum 3:1 ratio) to all interactive date cells.",
    },
    {
      severity: "major",
      category: "Colour",
      wcag: "1.4.3",
      title: "Insufficient contrast on disabled dates",
      description:
        "Disabled dates use #999 on #fff (2.8:1 ratio), below the 4.5:1 WCAG AA minimum. Users with low vision cannot distinguish available from unavailable dates.",
      recommendation:
        "Use pattern fills or text labels in addition to colour to indicate unavailable dates.",
    },
    {
      severity: "major",
      category: "Cognitive",
      wcag: "3.2.2",
      title: "Multi-step form lacks progress indicator",
      description:
        "The 5-step booking process shows no progress bar or step counter. Users with ADHD reported feeling lost and unsure how much remained.",
      recommendation:
        "Add a step indicator (e.g. 'Step 2 of 5') at the top of each form page.",
    },
    {
      severity: "minor",
      category: "Content",
      wcag: "3.1.5",
      title: "Medical terminology without plain language alternatives",
      description:
        "Terms like 'triage assessment' and 'referral pathway' appear without explanation. Testers with dyslexia found these confusing.",
      recommendation:
        "Provide a glossary or inline tooltips explaining medical terms in plain English.",
    },
  ],
};

// ─── DEMO STEPS ───────────────────────────────────────────────

type DemoStep = "dashboard" | "jobs" | "session" | "report";

const STEP_ORDER: DemoStep[] = ["dashboard", "jobs", "session", "report"];
const STEP_LABELS: Record<DemoStep, string> = {
  dashboard: "Dashboard",
  jobs: "Job Board",
  session: "Live Session",
  report: "AI Report",
};

// ─── MAIN DEMO PAGE ───────────────────────────────────────────

export default function DemoPage() {
  const [step, setStep] = useState<DemoStep>("dashboard");
  const stepIndex = STEP_ORDER.indexOf(step);

  return (
    <div className="flex h-screen flex-col bg-background">
      {/* Top bar */}
      <header className="flex h-12 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-7 w-7 items-center justify-center bg-primary text-primary-foreground font-mono font-bold text-xs">
            OS
          </div>
          <span className="font-mono text-xs font-semibold tracking-wider text-foreground">
            OPENSCOUTER
          </span>
          <Badge variant="outline" className="text-[10px] ml-2">
            DEMO MODE
          </Badge>
        </div>

        {/* Step navigation */}
        <div className="flex items-center gap-1">
          {STEP_ORDER.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => setStep(s)}
              className={`px-3 py-1 font-mono text-xs transition-colors ${
                step === s
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {i + 1}. {STEP_LABELS[s]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => { if (stepIndex > 0) setStep(STEP_ORDER[stepIndex - 1]); }}
            className="inline-flex items-center gap-1 px-3 h-8 font-mono text-xs border border-border bg-transparent hover:bg-secondary disabled:opacity-50 disabled:pointer-events-none"
          >
            <ArrowLeft className="h-3 w-3" />
            Back
          </button>
          <button
            type="button"
            disabled={stepIndex === STEP_ORDER.length - 1}
            onClick={() => { if (stepIndex < STEP_ORDER.length - 1) setStep(STEP_ORDER[stepIndex + 1]); }}
            className="inline-flex items-center gap-1 px-3 h-8 font-mono text-xs bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 disabled:pointer-events-none"
          >
            Next
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {step === "dashboard" && <DemoDashboard />}
        {step === "jobs" && <DemoJobs />}
        {step === "session" && <DemoSession />}
        {step === "report" && <DemoReport />}
      </div>
    </div>
  );
}

// ─── STEP 1: DASHBOARD ───────────────────────────────────────

function DemoDashboard() {
  const stats = [
    { label: "Open Jobs", value: 12, icon: Briefcase },
    { label: "My Sessions", value: 3, icon: Video },
    { label: "Reports", value: 7, icon: FileText },
  ];

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6">
      <div>
        <h2 className="font-mono text-lg font-semibold tracking-wider">
          Welcome back, Alex
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Here&apos;s your testing overview
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                    {stat.label}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold">
                    {stat.value}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center bg-primary/10">
                  <stat.icon className="h-5 w-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              {
                text: "Completed session for Barclays Mobile Banking",
                badge: "Completed",
                color: "bg-success",
              },
              {
                text: "New report generated: Gov.uk Form Usability",
                badge: "Report",
                color: "bg-primary",
              },
              {
                text: "Payment received: £55.00",
                badge: "Payout",
                color: "bg-accent",
              },
            ].map((item, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-2 border-b border-border last:border-0"
              >
                <div className="flex items-center gap-3">
                  <div className={`h-2 w-2 ${item.color}`} />
                  <span className="text-sm">{item.text}</span>
                </div>
                <Badge variant="secondary">{item.badge}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="latch-glow">
        <CardContent className="p-6 flex items-center gap-4">
          <Shield className="h-8 w-8 text-primary shrink-0" />
          <div>
            <p className="font-mono text-sm font-semibold">SDG 10 & SDG 8</p>
            <p className="text-xs text-muted-foreground mt-1">
              OpenScouter creates paid opportunities for neurodivergent adults
              (SDG 8) while improving digital accessibility for everyone (SDG
              10).
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── STEP 2: JOB BOARD ───────────────────────────────────────

function DemoJobs() {
  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6">
      <div>
        <h2 className="font-mono text-lg font-semibold tracking-wider">
          JOB BOARD
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Available accessibility testing opportunities
        </p>
      </div>

      <div className="space-y-3">
        {MOCK_JOBS.map((job) => (
          <Card
            key={job.id}
            className="hover:border-primary/50 transition-colors cursor-pointer"
          >
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium">{job.title}</h3>
                    <Badge variant="success">Open</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {job.description}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Briefcase className="h-3 w-3" />
                      {job.org}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {job.maxTesters} testers needed
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {job.created}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {job.categories.map((cat) => (
                      <Badge
                        key={cat}
                        variant="outline"
                        className="text-[10px]"
                      >
                        {cat}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="text-right shrink-0 ml-4">
                  <p className="font-mono text-lg font-bold text-primary">
                    £{job.pay}
                  </p>
                  <p className="text-[10px] text-muted-foreground uppercase">
                    per session
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── STEP 3: LIVE SESSION ─────────────────────────────────────

function DemoSession() {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [showWebcam, setShowWebcam] = useState(true);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Tasks
  const [tasks, setTasks] = useState(
    MOCK_TASKS.map((t, i) => ({
      ...t,
      order: i + 1,
      status: "pending" as "pending" | "in_progress" | "completed" | "skipped",
    }))
  );

  // AI chat
  const [messages, setMessages] = useState<
    { role: "user" | "assistant"; content: string }[]
  >([
    {
      role: "assistant",
      content:
        "Hi! I'm the Latch Guide, your AI companion for this testing session. I'll help you through each task and flag any accessibility issues I notice. Ready to begin?",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [aiResponseIndex, setAiResponseIndex] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Notes
  const [notes, setNotes] = useState<
    { content: string; author: string; severity?: string }[]
  >([]);
  const [noteInput, setNoteInput] = useState("");

  // Timer
  useEffect(() => {
    if (isRecording && !isPaused) {
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording, isPaused]);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSendChat() {
    if (!chatInput.trim()) return;
    setMessages((prev) => [
      ...prev,
      { role: "user" as const, content: chatInput.trim() },
    ]);
    setChatInput("");

    // Simulate AI response
    setTimeout(() => {
      const response =
        MOCK_AI_RESPONSES[aiResponseIndex % MOCK_AI_RESPONSES.length];
      setMessages((prev) => [
        ...prev,
        { role: "assistant" as const, content: response },
      ]);
      setAiResponseIndex((i) => i + 1);
    }, 1200);
  }

  function handleAddNote() {
    if (!noteInput.trim()) return;
    setNotes((prev) => [
      ...prev,
      { content: noteInput.trim(), author: "tester" },
    ]);
    setNoteInput("");
  }

  return (
    <div className="flex h-full flex-col">
      {/* Session controls bar */}
      <div className="flex h-10 items-center justify-between border-b border-border px-4">
        <span className="text-xs text-muted-foreground">
          NHS Portal Accessibility Audit — nhs.uk/booking
        </span>
        <div className="flex items-center gap-3">
          {isRecording && (
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-destructive opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-destructive" />
              </span>
              <span className="font-mono text-xs text-destructive">
                REC {formatDuration(elapsed)}
              </span>
            </div>
          )}
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setIsMuted(!isMuted)}
            className="h-7 w-7"
          >
            {isMuted ? (
              <MicOff className="h-3.5 w-3.5 text-destructive" />
            ) : (
              <Mic className="h-3.5 w-3.5" />
            )}
          </Button>
          {!isRecording ? (
            <Button size="sm" className="h-7 text-xs" onClick={() => setIsRecording(true)}>
              <Video className="h-3 w-3 mr-1" />
              Start Session
            </Button>
          ) : (
            <>
              <Button
                size="icon"
                variant="outline"
                onClick={() => setIsPaused(!isPaused)}
                className="h-7 w-7"
              >
                <Pause className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="destructive"
                className="h-7 text-xs"
                onClick={() => {
                  setIsRecording(false);
                  if (timerRef.current) clearInterval(timerRef.current);
                }}
              >
                <Square className="h-3 w-3 mr-1" />
                End
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Resizable panels */}
      <div className="flex-1 overflow-hidden">
        <ResizablePanelGroup orientation="horizontal">
          {/* Left: Screen + Tasks */}
          <ResizablePanel defaultSize={65} minSize={40}>
            <ResizablePanelGroup orientation="vertical">
              {/* Screen area */}
              <ResizablePanel defaultSize={65} minSize={30}>
                <div className="relative h-full bg-black/50 flex items-center justify-center">
                  {isRecording ? (
                    <div className="flex flex-col items-center gap-3">
                      <Monitor className="h-12 w-12 text-primary animate-pulse" />
                      <p className="text-sm text-muted-foreground">
                        Screen sharing active — testing nhs.uk/booking
                      </p>
                      <p className="text-xs text-muted-foreground">
                        (In production, the tester&apos;s screen would appear here)
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-4">
                      <Monitor className="h-16 w-16 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Click &quot;Start Session&quot; to begin testing
                      </p>
                    </div>
                  )}

                  {/* Webcam PiP */}
                  {showWebcam && (
                    <div className="absolute bottom-4 right-4 h-28 w-40 border border-border bg-card flex items-center justify-center">
                      <div className="text-center">
                        <Camera className="h-6 w-6 text-muted-foreground mx-auto" />
                        <p className="text-[10px] text-muted-foreground mt-1">
                          Facial tracking
                        </p>
                      </div>
                    </div>
                  )}
                  <button
                    onClick={() => setShowWebcam(!showWebcam)}
                    className="absolute bottom-4 right-48 flex h-7 w-7 items-center justify-center bg-background/80 text-foreground hover:bg-background transition-colors"
                  >
                    {showWebcam ? (
                      <Camera className="h-3.5 w-3.5" />
                    ) : (
                      <CameraOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </ResizablePanel>

              <ResizableHandle />

              {/* Task panel */}
              <ResizablePanel defaultSize={35} minSize={20}>
                <div className="flex h-full flex-col border-t border-border">
                  <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider">
                      Tasks
                    </h3>
                    <span className="font-mono text-xs text-muted-foreground">
                      {tasks.filter((t) => t.status === "completed").length}/
                      {tasks.length}
                    </span>
                  </div>
                  <div className="h-1 bg-border">
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{
                        width: `${
                          (tasks.filter((t) => t.status === "completed").length /
                            tasks.length) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                  <div className="flex-1 overflow-y-auto p-3 space-y-1">
                    {tasks.map((task, i) => (
                      <button
                        key={i}
                        className={`w-full flex items-start gap-3 px-3 py-2.5 text-left transition-colors ${
                          task.status === "in_progress"
                            ? "bg-primary/5 border border-primary/20"
                            : task.status === "completed"
                            ? "opacity-60"
                            : "hover:bg-white/5"
                        }`}
                        onClick={() => {
                          setTasks((prev) =>
                            prev.map((t, j) =>
                              j === i
                                ? {
                                    ...t,
                                    status:
                                      t.status === "pending"
                                        ? "in_progress"
                                        : t.status === "in_progress"
                                        ? "completed"
                                        : t.status,
                                  }
                                : t
                            )
                          );
                        }}
                      >
                        <div className="mt-0.5 shrink-0">
                          {task.status === "completed" ? (
                            <CheckCircle className="h-4 w-4 text-success" />
                          ) : task.status === "in_progress" ? (
                            <Play className="h-4 w-4 text-primary" />
                          ) : (
                            <Circle className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {task.order}.
                            </span>
                            <span
                              className={`text-sm ${
                                task.status === "completed"
                                  ? "line-through text-muted-foreground"
                                  : ""
                              }`}
                            >
                              {task.title}
                            </span>
                          </div>
                          {task.description && (
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                              {task.description}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>

          <ResizableHandle />

          {/* Right: AI Chat + Notes */}
          <ResizablePanel defaultSize={35} minSize={25}>
            <ResizablePanelGroup orientation="vertical">
              {/* Latch Guide */}
              <ResizablePanel defaultSize={55} minSize={30}>
                <div className="flex h-full flex-col border-t border-border">
                  <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
                    <div className="flex h-5 w-5 items-center justify-center bg-accent text-accent-foreground text-[10px] font-mono font-bold">
                      AI
                    </div>
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider">
                      Latch Guide
                    </h3>
                    <Badge variant="outline" className="text-[10px] ml-auto">
                      FLock AI
                    </Badge>
                  </div>
                  <div
                    className="flex-1 overflow-y-auto p-3 space-y-3"
                    role="log"
                  >
                    {messages.map((msg, i) => (
                      <div
                        key={i}
                        className={`flex gap-2 ${
                          msg.role === "user" ? "flex-row-reverse" : ""
                        }`}
                      >
                        <div className="shrink-0 mt-0.5">
                          {msg.role === "assistant" ? (
                            <div className="flex h-6 w-6 items-center justify-center bg-accent/20 text-accent">
                              <Bot className="h-3.5 w-3.5" />
                            </div>
                          ) : (
                            <div className="flex h-6 w-6 items-center justify-center bg-primary/20 text-primary">
                              <User className="h-3.5 w-3.5" />
                            </div>
                          )}
                        </div>
                        <div
                          className={`max-w-[85%] px-3 py-2 text-sm ${
                            msg.role === "user"
                              ? "bg-primary/10 text-foreground"
                              : "bg-card text-foreground"
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                  <div className="flex gap-2 border-t border-border p-3">
                    <Input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && !e.shiftKey && handleSendChat()
                      }
                      placeholder="Ask the Latch Guide..."
                      className="flex-1"
                    />
                    <Button
                      size="icon"
                      onClick={handleSendChat}
                      disabled={!chatInput.trim()}
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </ResizablePanel>

              <ResizableHandle />

              {/* Notes */}
              <ResizablePanel defaultSize={45} minSize={20}>
                <div className="flex h-full flex-col border-t border-border">
                  <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider">
                      Session Notes
                    </h3>
                    <span className="font-mono text-xs text-muted-foreground">
                      {notes.length}
                    </span>
                  </div>
                  <div className="flex-1 overflow-y-auto p-3 space-y-2">
                    {notes.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-4 text-center">
                        Notes will appear here as you test
                      </p>
                    ) : (
                      notes.map((note, i) => (
                        <div
                          key={i}
                          className="border-b border-border pb-2 last:border-0"
                        >
                          <div className="flex items-center gap-1.5 mb-1">
                            <Badge
                              variant="outline"
                              className="text-[10px]"
                            >
                              {note.author}
                            </Badge>
                          </div>
                          <p className="text-xs leading-relaxed">
                            {note.content}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="flex gap-2 border-t border-border p-3">
                    <Input
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAddNote()}
                      placeholder="Add a note..."
                      className="flex-1 text-xs"
                    />
                    <Button
                      size="icon"
                      variant="outline"
                      onClick={handleAddNote}
                      className="h-9 w-9"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}

// ─── STEP 4: REPORT ───────────────────────────────────────────

function DemoReport() {
  const r = MOCK_REPORT;
  const severityIcon: Record<string, typeof AlertCircle> = {
    critical: AlertCircle,
    major: AlertTriangle,
    minor: Info,
  };

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6">
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{r.org}</span>
          <span>/</span>
          <span>{r.job}</span>
        </div>
        <h2 className="font-mono text-xl font-semibold tracking-wider">
          {r.title}
        </h2>
        <p className="text-sm text-muted-foreground">
          Generated 3 March 2026
        </p>
      </div>

      {/* Score */}
      <Card className="latch-glow">
        <CardContent className="p-6 flex items-center gap-6">
          <div className="flex h-20 w-20 items-center justify-center font-mono text-3xl font-bold bg-warning/20 text-warning border border-warning/30">
            {r.score}
          </div>
          <div>
            <p className="font-mono text-sm font-semibold uppercase tracking-wider">
              Accessibility Score
            </p>
            <p className="text-sm text-muted-foreground mt-1">{r.summary}</p>
          </div>
        </CardContent>
      </Card>

      {/* Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Findings ({r.insights.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {r.insights.map((insight, i) => {
              const Icon = severityIcon[insight.severity] || Info;
              return (
                <div
                  key={i}
                  className="border-b border-border pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Badge
                      variant={
                        insight.severity === "critical"
                          ? "destructive"
                          : insight.severity === "major"
                          ? "warning"
                          : "secondary"
                      }
                      className="gap-1"
                    >
                      <Icon className="h-3 w-3" />
                      {insight.severity}
                    </Badge>
                    <span className="text-xs font-mono text-muted-foreground">
                      {insight.category}
                    </span>
                    <span className="text-xs font-mono text-primary">
                      WCAG {insight.wcag}
                    </span>
                  </div>
                  <h4 className="font-medium text-sm">{insight.title}</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    {insight.description}
                  </p>
                  <p className="text-sm text-primary/80 mt-2">
                    Recommendation: {insight.recommendation}
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
