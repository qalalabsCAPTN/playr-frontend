"use server"

import crypto from "crypto";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getPaymentMode, isLiveRazorpayEnabled } from "@/lib/payment-mode";

export async function createRazorpayOrderAction(amount: number) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    throw new Error("Unauthorized to create payment order");
  }

  const mode = getPaymentMode();

  if (!isLiveRazorpayEnabled()) {
    if (mode === "production") {
      throw new Error("Live Razorpay is not fully configured. Order was not charged.");
    }
    // Mock/test: never call the Razorpay Orders API.
    const mockProviderOrderId = `order_mock_${crypto.randomBytes(8).toString("hex")}`;
    return {
      orderId: mockProviderOrderId,
      amount: amount * 100,
      currency: "INR",
      mode,
    };
  }

  throw new Error("Live Razorpay order creation is not enabled in this storefront phase.");
}

export async function verifyPaymentSignatureAction(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string
) {
  const session = await getServerSession(authOptions);
  
  if (!session?.user) {
    throw new Error("Unauthorized");
  }

  if (!isLiveRazorpayEnabled()) {
    throw new Error("Live payment verification is disabled");
  }

  const secret = process.env.RAZORPAY_SECRET;
  if (!secret) {
    throw new Error("Razorpay secret is not configured");
  }

  const body = razorpayOrderId + "|" + razorpayPaymentId;
  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(body.toString())
    .digest("hex");

  if (expectedSignature !== razorpaySignature) {
    throw new Error("Invalid payment signature");
  }

  return { verified: true, paymentId: razorpayPaymentId };
}
