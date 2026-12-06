import { NextRequest, NextResponse } from "next/server"

/**
 * Rejects a request whose Origin or Referer parses to a different origin, or is malformed.
 * Requests that send neither header are allowed through (returns null).
 * On rejection returns a 403 with cache-control: no-store.
 */
export function rejectExplicitCrossOrigin(request: NextRequest): NextResponse | null {
  const originValue = request.headers.get("origin") ?? request.headers.get("referer")
  if (!originValue) return null
  try {
    if (new URL(originValue).origin !== request.nextUrl.origin) {
      return NextResponse.json(
        { error: "Invalid request origin" },
        {
          status: 403,
          headers: { "cache-control": "no-store" },
        },
      )
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid request origin" },
      {
        status: 403,
        headers: { "cache-control": "no-store" },
      },
    )
  }
  return null
}
