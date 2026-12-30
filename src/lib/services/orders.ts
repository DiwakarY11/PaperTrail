import { db } from "../db";
import { APP_TODAY } from "../config";
import { orderSchema } from "../domain/order";
import { assess, calculateDueDate } from "../domain/deadlines";
import { transition, Conflict, type Change } from "../domain/transitions";
import type { Order } from "@prisma/client";
export class Missing extends Error {}
function present(row: Order) {
  const order = orderSchema.strip().parse(row);
  return assess({ ...order, version: row.version }, APP_TODAY);
}
export async function allOrders() {
  return (await db.order.findMany({ orderBy: { reference: "asc" } })).map(
    present,
  );
}
export async function detail(reference: string) {
  const row = await db.order.findUnique({
    where: { reference },
    include: { history: { orderBy: { id: "asc" } } },
  });
  if (!row) return null;
  return { ...present(row), history: row.history };
}
export async function changeOrder(reference: string, input: Change) {
  const row = await db.order.findUnique({ where: { reference } });
  if (!row) throw new Missing();
  if (row.version !== input.version) throw new Conflict();
  const next = transition(present(row), input);
  // Compare and swap as the first write so a second writer cannot reuse our read.
  await db.$transaction(async (tx) => {
    const result = await tx.order.updateMany({
      where: { id: row.id, version: input.version },
      data: { ...next, stageSince: APP_TODAY, version: { increment: 1 } },
    });
    if (!result.count) throw new Conflict();
    await tx.orderHistory.create({
      data: {
        orderId: row.id,
        actor: input.actor,
        action: input.action,
        previousStage: row.stage,
        newStage: next.stage,
        reason: next.holdReason,
        changedAt: new Date(),
      },
    });
  });
  return { stage: next.stage, version: input.version + 1 };
}
export async function track(where: { reference: string; email: string }) {
  const row = await db.order.findFirst({ where });
  if (!row) throw new Missing();
  const { reference, service, stage, receivedOn, heldFrom } = present(row);
  const due = calculateDueDate({ service, receivedOn });
  const delayed = stage !== "DELIVERED" && due < APP_TODAY;
  return {
    reference,
    service,
    stage,
    receivedOn,
    pausedAt: heldFrom,
    delayed,
    expected:
      delayed || stage === "DELIVERED" || stage === "ON_HOLD" ? null : due,
  };
}
export type Tracking = Awaited<ReturnType<typeof track>>;
