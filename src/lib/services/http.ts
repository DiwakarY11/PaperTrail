import type { z } from "zod";
import { Conflict } from "../domain/transitions";
import { Missing } from "./orders";
export async function respond<T>(
  request: Request,
  schema: z.ZodType<T>,
  service: (input: T) => Promise<unknown>,
  missing = "Order not found.",
) {
  function send(data: unknown, status = 200) {
    return Response.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  try {
    const result = schema.safeParse(await request.json().catch(() => null));
    if (!result.success)
      return send({ error: "Check the submitted fields." }, 400);
    return send(await service(result.data));
  } catch (error) {
    if (error instanceof Missing) return send({ error: missing }, 404);
    if (error instanceof Conflict)
      return send(
        {
          error:
            "Order changed or action unavailable. Review the latest stage before retrying.",
        },
        409,
      );
    console.error(
      "Order request failed",
      error instanceof Error ? error.name : "Unknown",
    );
    return send(
      { error: "Unable to process your request. Please retry." },
      500,
    );
  }
}
