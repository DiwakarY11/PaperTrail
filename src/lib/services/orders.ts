import { db } from "../db";
import { cookies } from "next/headers";
import { demoCookie, publicDemo, sampleWorkspace, validSession } from "../demo";
import { APP_TODAY } from "../config";
import { orderSchema } from "../domain/order";
import { assess, calculateDueDate } from "../domain/deadlines";
import { transition, Conflict, type Change } from "../domain/transitions";
import type { Order } from "@prisma/client";
export class Missing extends Error {}

// The public demo never reads the original shared workspace, even without a cookie.
async function workspace(write = false) {
  if (!publicDemo) return "";
  const id = (await cookies()).get(demoCookie)?.value;
  if (!validSession(id)) {
    if (write) throw new Conflict();
    return sampleWorkspace;
  }
  const key = "demo-" + id;
  if (
    write ||
    (await db.order.findFirst({
      where: { workspace: key },
      select: { id: true },
    }))
  )
    return key;
  return sampleWorkspace;
}
function present(row: Order) {
  const order = orderSchema.strip().parse(row);
  return assess({ ...order, version: row.version }, APP_TODAY);
}
export async function allOrders() {
  return (
    await db.order.findMany({
      where: { workspace: await workspace() },
      orderBy: { reference: "asc" },
    })
  ).map(present);
}
export async function detail(reference: string) {
  const row = await db.order.findUnique({
    where: { workspace_reference: { workspace: await workspace(), reference } },
    include: { history: { orderBy: { id: "asc" } } },
  });
  if (!row) return null;
  return { ...present(row), history: row.history };
}
export async function changeOrder(reference: string, input: Change) {
  const key = await workspace(true);
  const where = { workspace_reference: { workspace: key, reference } };
  let row = await db.order.findUnique({ where });
  if (!row && publicDemo) {
    // Copy the pristine samples only on the first valid edit. Competing first
    // requests reuse the same records via upsert and the version check below.
    const samples = await db.order.findMany({
      where: { workspace: sampleWorkspace },
    });
    const source = samples.find((o) => o.reference === reference);
    if (!source) throw new Missing();
    if (input.version !== 0) throw new Conflict();
    transition(present(source), input);
    // Reclaim expired demo copies on the next first edit. Never purge local orders.
    const expired = {
      workspace: { startsWith: "demo-" },
      createdAt: { lt: new Date(Date.now() - 86400000) },
    };
    await db.$transaction([
      db.orderHistory.deleteMany({ where: { order: expired } }),
      db.order.deleteMany({ where: expired }),
      ...samples.map((sample) =>
        db.order.upsert({
          where: {
            workspace_reference: {
              workspace: key,
              reference: sample.reference,
            },
          },
          create: { ...orderSchema.strip().parse(sample), workspace: key },
          update: {},
        }),
      ),
    ]);
    row = await db.order.findUnique({ where });
  }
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
  const row = await db.order.findFirst({
    where: { ...where, workspace: await workspace() },
  });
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
