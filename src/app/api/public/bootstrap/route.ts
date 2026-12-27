import { NextResponse } from "next/server";
import { getPublicVendors, getSiteSettings } from "@/lib/data";
import { resolveEffectivePaymentMode } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [settings, vendors] = await Promise.all([
      getSiteSettings(),
      getPublicVendors(),
    ]);
    const effectiveMode = resolveEffectivePaymentMode(settings.payment_mode);
    return NextResponse.json({
      settings,
      vendors,
      paymentModeEffective: effectiveMode,
      razorpayKeyId:
        effectiveMode === "razorpay" ? process.env.RAZORPAY_KEY_ID ?? null : null,
    });
  } catch (err) {
    console.error("[api/public/bootstrap]", err);
    return NextResponse.json(
      { error: "Unable to load booking data. Please try again." },
      { status: 500 }
    );
  }
}
