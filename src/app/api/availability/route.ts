import { NextRequest, NextResponse } from "next/server";
import { getNightAvailability, getTentTypeAvailability } from "@/lib/data";
import { addDaysIso } from "@/lib/utils";

export const dynamic = "force-dynamic";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const checkIn = searchParams.get("checkIn");
    const nightsRaw = searchParams.get("nights");
    const startParam = searchParams.get("start");
    const endParam = searchParams.get("end");
    const tentTypeId = searchParams.get("tentTypeId");

    let start = "";
    let end = "";

    if (checkIn && DATE_RE.test(checkIn)) {
      const nights = Math.min(Math.max(Number(nightsRaw || 1), 1), 14);
      start = checkIn;
      end = addDaysIso(checkIn, nights - 1);
    } else if (
      startParam &&
      endParam &&
      DATE_RE.test(startParam) &&
      DATE_RE.test(endParam) &&
      startParam <= endParam
    ) {
      start = startParam;
      end = endParam;
    } else {
      return NextResponse.json(
        { error: "Provide valid checkIn+nights or start+end dates." },
        { status: 400 }
      );
    }

    const nights =
      tentTypeId && /^[0-9a-f-]{36}$/i.test(tentTypeId)
        ? await getTentTypeAvailability(tentTypeId, start, end)
        : await getNightAvailability(start, end);
    const minRemaining =
      nights.length > 0
        ? Math.min(...nights.map((n) => n.remaining_count))
        : 0;
    const totalCapacity =
      nights.length > 0
        ? Math.min(...nights.map((n) => n.total_capacity))
        : 0;

    return NextResponse.json({
      start,
      end,
      minRemaining,
      totalCapacity,
      nights,
    });
  } catch (err) {
    console.error("[api/availability]", err);
    return NextResponse.json(
      { error: "Unable to check availability." },
      { status: 500 }
    );
  }
}
