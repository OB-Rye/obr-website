import { waitUntil } from "@vercel/functions";
import { NextResponse } from "next/server";
import { recordGeoHit } from "@/lib/geo-counter";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const preferredRegion = ["fra1", "arn1"];

export function POST(request: Request) {
  waitUntil(recordGeoHit(request.headers));
  return new NextResponse(null, {
    status: 204,
    headers: { "Cache-Control": "no-store" },
  });
}
