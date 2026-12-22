export type TestOutcome = 'approve' | 'decline';

export type PaymentResult = { ok: true; paymentId: string } | { ok: false };

/**
 * Pretend payment. It moves no money and takes no card details.
 * To accept real payments, replace the body with a call to a provider such as Stripe.
 */
export async function takeTestPayment(amountCents: number, outcome: TestOutcome): Promise<PaymentResult> {
  if (outcome === 'decline' || amountCents <= 0) {
    return { ok: false };
  }
  return { ok: true, paymentId: `test_${crypto.randomUUID()}` };
}
