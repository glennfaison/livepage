import { NextRequest, NextResponse } from "next/server"
import { LINKEDIN_SESSION_COOKIE, rejectExplicitCrossOrigin } from "@/server/features/linkedin-profile"

export const POST = (request: NextRequest) => {
  const rejected = rejectExplicitCrossOrigin(request)
  if (rejected) return rejected
  const response = new NextResponse(null, { status: 204 })
  response.cookies.set(LINKEDIN_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/linkedin-profile",
    maxAge: 0,
  })
  return response
}
