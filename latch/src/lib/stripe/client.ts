import Stripe from "stripe";

let _stripe: Stripe | null = null;

export const stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    if (!_stripe) {
      _stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
        apiVersion: "2026-02-25.clover",
        typescript: true,
      });
    }
    return (_stripe as unknown as Record<string | symbol, unknown>)[prop];
  },
});

/**
 * Create a Stripe Connect account for a tester.
 * Uses Express accounts — simplest onboarding for marketplace payouts.
 */
export async function createConnectAccount(email: string) {
  const account = await stripe.accounts.create({
    type: "express",
    email,
    country: "GB",
    capabilities: {
      transfers: { requested: true },
    },
    business_type: "individual",
    metadata: {
      platform: "openscouter",
    },
  });

  return account;
}

/**
 * Create an onboarding link for a tester's Stripe Connect account.
 */
export async function createOnboardingLink(
  accountId: string,
  returnUrl: string,
  refreshUrl: string
) {
  const link = await stripe.accountLinks.create({
    account: accountId,
    return_url: returnUrl,
    refresh_url: refreshUrl,
    type: "account_onboarding",
  });

  return link;
}

/**
 * Create a transfer to pay a tester after a completed session.
 */
export async function createPayout(
  connectedAccountId: string,
  amountPence: number,
  sessionId: string
) {
  const transfer = await stripe.transfers.create({
    amount: amountPence,
    currency: "gbp",
    destination: connectedAccountId,
    metadata: {
      session_id: sessionId,
      platform: "openscouter",
    },
  });

  return transfer;
}
