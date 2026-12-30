import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

// Protect the entire shared demo, including the staff mutation API.
export function proxy(request: NextRequest) {
  const password = process.env.PAPERTRAIL_DEMO_PASSWORD;
  if (!password && !process.env.RAILWAY_PROJECT_ID) return NextResponse.next();
  if (!password) return new Response("Demo unavailable", { status: 503 });

  const expected = Buffer.from(
    "Basic " + Buffer.from("demo:" + password).toString("base64"),
  );
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  if (
    expected.length !== provided.length ||
    !timingSafeEqual(expected, provided)
  ) {
    return new Response("Private PaperTrail demo", {
      status: 401,
      headers: {
        "WWW-Authenticate": 'Basic realm="PaperTrail demo"',
        "Cache-Control": "private, no-store",
      },
    });
  }
  if (
    request.method === "POST" &&
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    return new Response("Forbidden", { status: 403 });
  }
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
