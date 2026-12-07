import { allOccupancy } from "@/lib/occupancy";

export const dynamic = "force-dynamic";

/**
 * Current occupancy per club. Today this is a time-of-day model; at launch it is swapped for
 * counts read from the clubs' Face-ID turnstile system (entries − exits).
 */
export async function GET() {
  return Response.json({ clubs: allOccupancy(), source: "model", at: new Date().toISOString() }, { headers: { "cache-control": "no-store" } });
}
