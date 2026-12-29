import { NextResponse } from "next/server";
import { getPublicTentTypes, getPublicVendors, getSiteSettings } from "@/lib/data";
import { resolveEffectivePaymentMode } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [settings, vendors, tentTypes] = await Promise.all([
      getSiteSettings(),
      getPublicVendors(),
      getPublicTentTypes(),
    ]);
    const effectiveMode = resolveEffectivePaymentMode(settings.payment_mode);
    return NextResponse.json({
      settings,
      vendors,
      tentTypes,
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
