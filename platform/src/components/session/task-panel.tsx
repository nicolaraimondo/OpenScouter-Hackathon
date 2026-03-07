"use client";

import { CheckCircle, Circle, Play } from "lucide-react";

interface Task {
  id?: string;
  title: string;
  description?: string;
  order: number;
  status: "pending" | "in_progress" | "completed" | "skipped";
}

interface TaskPanelProps {
  tasks: Task[];
  onTaskUpdate: (index: number, status: Task["status"]) => void;
}

export function TaskPanel({ tasks, onTaskUpdate }: TaskPanelProps) {
  const completedCount = tasks.filter((t) => t.status === "completed").length;

  return (
    <div className="flex h-full flex-col border-t border-border">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <h3 className="text-sm font-semibold">
          Tasks
        </h3>
        <span className="text-xs text-muted-foreground">
          {completedCount}/{tasks.length}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-border">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{
            width: tasks.length
              ? `${(completedCount / tasks.length) * 100}%`
              : "0%",
          }}
        />
      </div>

      {/* Task list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1" role="list" aria-label="Testing tasks">
        {tasks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Circle className="h-6 w-6 text-muted-foreground/50 mb-2" />
            <p className="text-xs text-muted-foreground">
              No tasks assigned for this session
            </p>
          </div>
        )}
        {tasks.map((task, i) => (
          <div key={task.id || i} role="listitem">
          <button
            className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-md text-left transition-colors ${
              task.status === "in_progress"
                ? "bg-primary/5 border border-primary/20"
                : task.status === "completed"
                ? "opacity-60"
                : "hover:bg-muted/50"
            }`}
            aria-label={`Task ${task.order}: ${task.title} — ${task.status === "pending" ? "click to start" : task.status === "in_progress" ? "click to complete" : task.status}`}
            onClick={() => {
              const nextStatus =
                task.status === "pending"
                  ? "in_progress"
                  : task.status === "in_progress"
                  ? "completed"
                  : task.status;
              onTaskUpdate(i, nextStatus);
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
                <span className="text-xs text-muted-foreground">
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
          </div>
        ))}
      </div>
    </div>
  );
}
