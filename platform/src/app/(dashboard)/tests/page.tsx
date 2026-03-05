"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ClipboardList, Clock, Users, Plus, ExternalLink } from "lucide-react";
import { formatDate, humanize, TEST_STATUS_VARIANT } from "@/lib/utils";
import { MOCK_TESTS } from "@/lib/mock-data";
import type { TestCommission } from "@/types/database";

export default function TestsPage() {
  const [tests, setTests] = useState<TestCommission[]>(MOCK_TESTS);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("os_user_tests");
      if (stored) {
        const userTests = JSON.parse(stored) as TestCommission[];
        setTests([...userTests, ...MOCK_TESTS]);
      }
    } catch {
      // ignore parse errors
    }
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-b2b-h2">Your Tests</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Commission and monitor accessibility tests
          </p>
        </div>
        <Link href="/tests/new?step=1">
          <Button className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Commission New Test
          </Button>
        </Link>
      </div>

      {/* Test list */}
      <div className="space-y-3">
        {tests && tests.length > 0 ? (
          tests.map((test) => (
            <Link key={test.id} href={`/tests/${test.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium">{test.title}</h3>
                        <Badge variant={TEST_STATUS_VARIANT[test.status]}>
                          {humanize(test.status)}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {test.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDate(test.created_at)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {test.testers_assigned} of {test.max_testers} testers
                        </span>
                        <span className="flex items-center gap-1 truncate max-w-[200px]">
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          {test.target_url}
                        </span>
                      </div>
                      {test.required_nd_categories && test.required_nd_categories.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {test.required_nd_categories.map((cat: string) => (
                            <Badge key={cat} variant="outline" className="text-xs">
                              {humanize(cat)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <p className="text-lg font-bold text-primary">
                        {test.testers_completed}/{test.max_testers}
                      </p>
                      <p className="text-xs text-muted-foreground uppercase">
                        completed
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        ) : (
          <EmptyState
            icon={ClipboardList}
            title="No tests yet"
            description="Commission your first accessibility test to get started."
            action={{ label: "Commission New Test", href: "/tests/new?step=1" }}
          />
        )}
      </div>
    </div>
  );
}
