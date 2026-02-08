// Example: src/providers/payment/stripe.provider.ts
import { config } from "@/config";
import Stripe from "stripe";

const stripe = new Stripe(config.stripe.secretKey, {
  apiVersion: "2026-01-28.clover", // Use latest
});

export const stripeProvider = {
  verifyWebhook: (payload: Buffer, signature: string) => {
    return stripe.webhooks.constructEventAsync(
      payload,
      signature,
      config.stripe.webhookSecret,
    );
  },
};
