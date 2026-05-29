import { NextResponse } from "next/server";
import { getDeepStateLayers } from "@/server/deepStateCache";

export const dynamic = "force-dynamic";

export async function GET() {
  const payload = await getDeepStateLayers();
  return NextResponse.json(payload);
}
