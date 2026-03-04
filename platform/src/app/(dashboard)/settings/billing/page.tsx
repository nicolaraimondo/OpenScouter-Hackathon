import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { MOCK_PLAN, MOCK_INVOICES } from "@/lib/mock-data";
import { Check, Download } from "lucide-react";

const PLANS = [
  {
    name: "Starter",
    price: 200000,
    tests: 5,
    features: [
      "5 accessibility tests per month",
      "Basic AI-generated reports",
      "Email support",
      "1 team member",
    ],
  },
  {
    name: "Growth",
    price: 400000,
    tests: 12,
    highlighted: true,
    features: [
      "12 accessibility tests per month",
      "Advanced AI reports with action items",
      "Priority support",
      "5 team members",
      "Custom branding",
    ],
  },
  {
    name: "Enterprise",
    price: 0,
    tests: -1,
    features: [
      "Unlimited accessibility tests",
      "Dedicated account manager",
      "SLA guarantee",
      "Unlimited team members",
      "Custom integrations",
      "On-premise deployment option",
    ],
  },
];

const INVOICE_STATUS_VARIANT: Record<string, "success" | "warning" | "destructive"> = {
  paid: "success",
  pending: "warning",
  failed: "destructive",
};

export default async function BillingPage() {
  const plan = MOCK_PLAN;
  const invoices = MOCK_INVOICES;
  const usagePercent = Math.round((plan.tests_used / plan.tests_limit) * 100);

  return (
    <div className="space-y-8">
      {/* Header */}
      <h2 className="text-b2b-h2">Billing &amp; Plans</h2>

      {/* Current plan */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Current Plan</CardTitle>
            <Badge>{plan.name}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-baseline justify-between">
            <p className="text-2xl font-bold">
              {formatCurrency(plan.price)}
              <span className="text-sm font-normal text-muted-foreground">
                /month
              </span>
            </p>
            <p className="text-sm text-muted-foreground">
              Renews {formatDate(plan.renewal_date)}
            </p>
          </div>

          {/* Usage bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Tests used</span>
              <span className="font-medium">
                {plan.tests_used} of {plan.tests_limit}
              </span>
            </div>
            <div className="h-2 rounded-full bg-secondary">
              <div
                className="h-2 rounded-full bg-primary transition-all"
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>

          <Button variant="outline">
            Upgrade Plan
          </Button>
        </CardContent>
      </Card>

      {/* Plan comparison */}
      <div>
        <h3 className="text-b2b-h3 mb-4">Compare Plans</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLANS.map((p) => {
            const isCurrent = p.name === plan.name;

            return (
              <Card
                key={p.name}
                className={
                  p.highlighted
                    ? "border-2 border-primary"
                    : ""
                }
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{p.name}</CardTitle>
                    {isCurrent && (
                      <Badge variant="secondary">Current Plan</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-2xl font-bold">
                    {p.price > 0 ? (
                      <>
                        {formatCurrency(p.price)}
                        <span className="text-sm font-normal text-muted-foreground">
                          /month
                        </span>
                      </>
                    ) : (
                      "Custom"
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {p.tests === -1
                      ? "Unlimited tests"
                      : `${p.tests} tests per month`}
                  </p>
                  <ul className="space-y-2">
                    {p.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-sm"
                      >
                        <Check className="h-4 w-4 mt-0.5 text-success shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  {isCurrent ? (
                    <Button variant="secondary" disabled className="w-full">
                      Current Plan
                    </Button>
                  ) : p.name === "Enterprise" ? (
                    <Button variant="outline" className="w-full">
                      Contact Sales
                    </Button>
                  ) : (
                    <Button variant="default" className="w-full">
                      {p.price < plan.price ? "Downgrade" : "Upgrade"}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Invoice history */}
      <Card>
        <CardHeader>
          <CardTitle>Invoice History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Date
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Description
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Amount
                </th>
                <th className="text-left text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Status
                </th>
                <th className="text-right text-[10px] uppercase tracking-wider text-muted-foreground p-4">
                  Download
                </th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr
                  key={invoice.id}
                  className="border-b border-border last:border-0 hover:bg-muted/50"
                >
                  <td className="p-4 text-sm">
                    {formatDate(invoice.date)}
                  </td>
                  <td className="p-4 text-sm">
                    {invoice.description}
                  </td>
                  <td className="p-4 text-sm font-medium">
                    {formatCurrency(invoice.amount)}
                  </td>
                  <td className="p-4">
                    <Badge variant={INVOICE_STATUS_VARIANT[invoice.status]}>
                      {invoice.status}
                    </Badge>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      className="inline-flex items-center justify-center h-8 w-8 rounded-lg hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground"
                      aria-label={`Download invoice ${invoice.id}`}
                    >
                      <Download className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
