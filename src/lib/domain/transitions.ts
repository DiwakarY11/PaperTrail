import { z } from "zod";
import { active, steps, type Stage } from "./order";
const base = {
  actor: z.string().trim().min(1).max(80),
  version: z.int().min(0).max(2147483646),
};
export const mutation = z.discriminatedUnion("action", [
  z.strictObject({ ...base, action: z.literal("ADVANCE") }),
  z.strictObject({
    ...base,
    action: z.literal("HOLD"),
    reason: z.string().trim().min(1).max(500),
  }),
  z.strictObject({ ...base, action: z.literal("RESUME") }),
]);
export type Change = z.infer<typeof mutation>;
export class Conflict extends Error {}
export function transition(
  order: { stage: Stage; heldFrom: string | null },
  input: Change,
) {
  const clear = { heldFrom: null, holdReason: null };
  if (input.action === "RESUME") {
    const previous = active.find((stage) => stage === order.heldFrom);
    if (order.stage !== "ON_HOLD" || !previous) throw new Conflict();
    return { ...clear, stage: previous };
  }
  if (order.stage === "DELIVERED" || order.stage === "ON_HOLD")
    throw new Conflict();
  if (input.action === "HOLD") {
    if (!input.reason.trim()) throw new Conflict();
    return {
      stage: "ON_HOLD" as const,
      heldFrom: order.stage,
      holdReason: input.reason.trim(),
    };
  }
  return { ...clear, stage: steps[steps.indexOf(order.stage) + 1] };
}
export const advanceLabel = {
  RECEIVED: "Mark documents checked",
  DOCS_CHECKED: "Mark as submitted",
  SUBMITTED: "Mark as issued",
  ISSUED: "Mark as delivered",
};
