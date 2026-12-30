import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { demoCookie, publicDemo, validSession } from "./lib/demo";

export function proxy(request: NextRequest) {
  if (!publicDemo) return NextResponse.next();
  if (
    request.method === "POST" &&
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return new Response("Forbidden", { status: 403 });

  let id = request.cookies.get(demoCookie)?.value;
  const fresh = !validSession(id);
  if (fresh) {
    id = randomUUID().replaceAll("-", "");
    request.cookies.set(demoCookie, id);
  }
  const response = NextResponse.next({ request: { headers: request.headers } });
  if (fresh && id)
    response.cookies.set(demoCookie, id, {
      httpOnly: true,
      secure: Boolean(process.env.RAILWAY_PROJECT_ID),
      sameSite: "lax",
      path: "/",
      maxAge: 86400,
    });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
