import { createClient } from "@/lib/supabase/server";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, PAYOUT_STATUS_VARIANT } from "@/lib/utils";
import type { PayoutWithTester } from "@/types/database";

export default async function AdminPayoutsPage() {
  const supabase = createClient();

  const { data: payouts } = await supabase
    .from("payouts")
    .select("*, profiles:tester_id(full_name, email)")
    .order("created_at", { ascending: false }) as { data: PayoutWithTester[] | null };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-mono text-lg font-semibold tracking-wider">
          PAYOUTS
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Tester payment management
        </p>
      </div>

      <Card>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  Tester
                </th>
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  Amount
                </th>
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  Status
                </th>
                <th className="text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground p-4">
                  Date
                </th>
              </tr>
            </thead>
            <tbody>
              {payouts && payouts.length > 0 ? (
                payouts.map((payout) => (
                  <tr
                    key={payout.id}
                    className="border-b border-border last:border-0 hover:bg-white/[0.02]"
                  >
                    <td className="p-4">
                      <p className="text-sm font-medium">
                        {payout.profiles?.full_name ?? "Unknown"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {payout.profiles?.email}
                      </p>
                    </td>
                    <td className="p-4 font-mono text-sm">
                      £{payout.amount}
                    </td>
                    <td className="p-4">
                      <Badge variant={PAYOUT_STATUS_VARIANT[payout.status]}>
                        {payout.status}
                      </Badge>
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">
                      {formatDate(payout.created_at)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-sm text-muted-foreground">
                    No payouts yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
