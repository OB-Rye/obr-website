import { NextResponse } from "next/server";
import { authorizeStatsRequest, getGeoStats, validateRange } from "@/lib/geo-counter";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = ["fra1", "arn1"];

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const auth = authorizeStatsRequest(request.headers.get("authorization"));
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status, headers: NO_STORE });
  }

  const url = new URL(request.url);
  const fromParam = url.searchParams.get("from");
  const toParam = url.searchParams.get("to");
  if (fromParam !== null || toParam !== null) {
    const from = fromParam?.trim() ?? "";
    const to = toParam?.trim() ?? "";
    if (!from || !to) {
      return NextResponse.json(
        { error: "from and to must be provided together as YYYY-MM-DD" },
        { status: 400, headers: NO_STORE },
      );
    }
    const rangeError = validateRange(from, to);
    if (rangeError) {
      return NextResponse.json({ error: rangeError }, { status: 400, headers: NO_STORE });
    }
    const stats = await getGeoStats({ from, to });
    return NextResponse.json(stats, { headers: NO_STORE });
  }

  const stats = await getGeoStats();
  return NextResponse.json(stats, { headers: NO_STORE });
}
