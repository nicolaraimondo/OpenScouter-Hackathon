import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe/client";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const supabase = createClient();

  const eventType: string = event.type;
  switch (eventType) {
    case "account.updated": {
      // Tester's Connect account updated
      const account = event.data.object as Stripe.Account;
      if (account.charges_enabled) {
        await supabase
          .from("tester_profiles")
          .update({ stripe_account_id: account.id })
          .eq("stripe_account_id", account.id);
      }
      break;
    }

    case "transfer.created": {
      // Payout initiated
      const transfer = event.data.object as Stripe.Transfer;
      const sessionId = (transfer.metadata as Record<string, string>)?.session_id;
      if (sessionId) {
        await supabase
          .from("payouts")
          .update({
            status: "processing",
            stripe_transfer_id: transfer.id,
          })
          .eq("session_id", sessionId);
      }
      break;
    }

    case "transfer.paid": {
      // Payout completed
      const transfer = event.data.object as Stripe.Transfer;
      if (transfer.id) {
        await supabase
          .from("payouts")
          .update({
            status: "completed",
            completed_at: new Date().toISOString(),
          })
          .eq("stripe_transfer_id", transfer.id);
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
