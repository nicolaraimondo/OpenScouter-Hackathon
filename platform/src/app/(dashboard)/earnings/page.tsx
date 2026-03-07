"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MOCK_EARNINGS, MOCK_EARNINGS_SUMMARY } from "@/lib/mock-data";
import { PoundSterling, ArrowUpRight } from "lucide-react";
import Link from "next/link";

const STATUS_STYLES: Record<string, string> = {
  paid: "bg-success/10 text-success border-success/20",
  pending: "bg-warning/10 text-warning border-warning/20",
  processing: "bg-primary/10 text-primary border-primary/20",
};

export default function EarningsPage() {
  const [sortField, setSortField] = useState<"date" | "amount">("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const summary = MOCK_EARNINGS_SUMMARY;
  const earnings = [...MOCK_EARNINGS].sort((a, b) => {
    if (sortField === "date") {
      return sortDir === "desc"
        ? new Date(b.date).getTime() - new Date(a.date).getTime()
        : new Date(a.date).getTime() - new Date(b.date).getTime();
    }
    return sortDir === "desc" ? b.amount - a.amount : a.amount - b.amount;
  });

  const hasEarnings = earnings.length > 0;

  function toggleSort(field: "date" | "amount") {
    if (sortField === field) {
      setSortDir(sortDir === "desc" ? "asc" : "desc");
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  }

  function formatAmount(pence: number) {
    return `\u00A3${(pence / 100).toFixed(0)}`;
  }

  if (!hasEarnings) {
    return (
      <div className="space-y-6">
        <h1 className="text-lg font-semibold">Earnings</h1>
        <Card>
          <CardContent className="py-12 text-center">
            <PoundSterling className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium mb-1">No earnings yet</p>
            <p className="text-sm text-muted-foreground">
              Your earnings will appear here after your first test.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-lg font-semibold">Earnings</h1>

      {/* Summary card */}
      <Card className="border-l-4 border-l-primary">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Total Earned</p>
              <p className="text-2xl font-semibold">{formatAmount(summary.totalEarned)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Pending</p>
              <p className="text-2xl font-semibold text-warning">{formatAmount(summary.pending)}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Next Payment</p>
              <p className="text-lg font-medium">{summary.nextPaymentDate}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transaction history */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-medium">Transaction History</p>
            <Link href="/settings" className="text-xs text-primary hover:underline flex items-center gap-1">
              Change payment method <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th
                    className="py-2 text-left text-sm font-medium text-muted-foreground"
                    aria-sort={sortField === "date" ? (sortDir === "desc" ? "descending" : "ascending") : undefined}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort("date")}
                      className={`inline-flex items-center gap-1 hover:text-foreground transition-colors ${sortField === "date" ? "text-foreground font-semibold" : ""}`}
                    >
                      Date {sortField === "date" && (sortDir === "desc" ? "\u2193" : "\u2191")}
                    </button>
                  </th>
                  <th className="py-2 text-left text-sm font-medium text-muted-foreground">
                    Test Name
                  </th>
                  <th
                    className="py-2 text-right text-sm font-medium text-muted-foreground"
                    aria-sort={sortField === "amount" ? (sortDir === "desc" ? "descending" : "ascending") : undefined}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort("amount")}
                      className={`inline-flex items-center gap-1 hover:text-foreground transition-colors ${sortField === "amount" ? "text-foreground font-semibold" : ""}`}
                    >
                      Amount {sortField === "amount" && (sortDir === "desc" ? "\u2193" : "\u2191")}
                    </button>
                  </th>
                  <th className="py-2 text-right text-sm font-medium text-muted-foreground">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {earnings.map((entry) => (
                  <tr key={entry.id} className="border-b border-border/50 last:border-0">
                    <td className="py-3 text-muted-foreground">
                      {new Date(entry.date).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-3 font-medium">{entry.testName}</td>
                    <td className="py-3 text-right font-medium">{formatAmount(entry.amount)}</td>
                    <td className="py-3 text-right">
                      <Badge className={`capitalize ${STATUS_STYLES[entry.status] ?? ""}`}>
                        {entry.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
