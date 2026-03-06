"use client";

import { useState, useEffect } from "react";
import { Moon } from "lucide-react";
import { cn } from "@/lib/utils";

export function CalmModeToggle() {
  const [calmMode, setCalmMode] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("openscouter-calm-mode");
    if (stored === "true") {
      setCalmMode(true);
      document.documentElement.setAttribute("data-calm", "true");
    }
  }, []);

  function toggle() {
    const next = !calmMode;
    setCalmMode(next);
    if (next) {
      document.documentElement.setAttribute("data-calm", "true");
    } else {
      document.documentElement.removeAttribute("data-calm");
    }
    localStorage.setItem("openscouter-calm-mode", String(next));
  }

  // Keyboard shortcut: Ctrl/Cmd + Shift + C
  useEffect(() => {
    function handleKeydown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === "C") {
        e.preventDefault();
        toggle();
      }
    }
    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calmMode]);

  return (
    <button
      onClick={toggle}
      className={cn(
        "flex h-11 w-11 items-center justify-center rounded-lg transition-colors",
        calmMode
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:text-foreground hover:bg-secondary"
      )}
      aria-label={`Calm Mode: reduce visual noise. Currently ${calmMode ? "on" : "off"}`}
      aria-pressed={calmMode}
    >
      <Moon className="h-4 w-4" aria-hidden="true" />
      <span className="sr-only">Keyboard shortcut: Ctrl+Shift+C</span>
    </button>
  );
}
