import { it, expect, afterAll, vi, beforeAll } from "vitest";
import { rmSync } from "node:fs";
import { temporaryDatabase } from "../database";
import { seed } from "../../prisma/import";
const temp = temporaryDatabase();
vi.stubEnv("PAPERTRAIL_DB", temp.url);
const { db } = await import("@/lib/db");
const { POST } = await import("@/app/api/orders/[reference]/actions/route");
const { POST: lookup } = await import("@/app/api/tracking/route");
beforeAll(async () => {
  await seed(db);
});
afterAll(async () => {
  await db.$disconnect();
  vi.unstubAllEnvs();
  rmSync(temp.directory, { recursive: true, force: true });
});
const request = (body: unknown) =>
  new Request("http://localhost", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const advance = { actor: " Ana ", version: 0, action: "ADVANCE" };
function change(body: unknown, reference = "PT-1001") {
  return POST(request(body), { params: Promise.resolve({ reference }) });
}
const read = (reference = "PT-1001") =>
  db.order.findUniqueOrThrow({
    where: { workspace_reference: { workspace: "", reference } },
    include: { history: { orderBy: { id: "asc" } } },
  });
it("rejects bad input and unknown orders", async () => {
  for (const payload of [
    "{",
    { ...advance, stage: "DELIVERED" },
    { ...advance, actor: " " },
    { ...advance, action: "HOLD" },
  ])
    expect((await change(payload)).status).toBe(400);
  expect((await change(advance, "PT-404")).status).toBe(404);
  for (const ref of ["PT-1004", "PT-1005"]) {
    expect((await change(advance, ref)).status).toBe(409);
    expect((await read(ref)).history).toHaveLength(0);
  }
});
it("accepts one concurrent update and preserves progress across imports", async () => {
  const responses = await Promise.all([change(advance), change(advance)]);
  expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
  expect(await seed(db)).toBe(12);
  expect(await read()).toMatchObject({
    stage: "ISSUED",
    version: 1,
    stageSince: "2027-01-11",
    history: [
      {
        previousStage: "SUBMITTED",
        newStage: "ISSUED",
        actor: "Ana",
        action: "ADVANCE",
      },
    ],
  });
  expect(await db.order.count({ where: { customerName: "Priya Nair" } })).toBe(
    2,
  );
});
it("preserves hold reasons after resume and accepts missing legacy reasons", async () => {
  const ref = "PT-1003";
  expect(
    (await change({ ...advance, action: "HOLD", reason: " scan " }, ref))
      .status,
  ).toBe(200);
  expect(
    (await change({ ...advance, action: "RESUME", version: 1 }, ref)).status,
  ).toBe(200);
  expect(await read(ref)).toMatchObject({
    stage: "RECEIVED",
    holdReason: null,
    heldFrom: null,
    history: [{ reason: "scan" }, { action: "RESUME" }],
  });
  expect(
    (await change({ ...advance, action: "RESUME" }, "PT-1009")).status,
  ).toBe(200);
  expect((await read("PT-1009")).stage).toBe("DOCS_CHECKED");
});
it("matches both normalized fields and only returns permitted fields", async () => {
  const details = { reference: " pt-1003 ", email: " Mei.Tanaka@EXAMPLE.com " };
  const result = await lookup(request(details));
  expect(result.headers.get("Cache-Control")).toContain("no-store");
  expect(await result.json()).toEqual({
    reference: "PT-1003",
    stage: "RECEIVED",
    service: "FINGERPRINT",
    receivedOn: "2027-01-07",
    expected: "2027-01-12",
    pausedAt: null,
    delayed: false,
  });
  const bad = await lookup(request({ ...details, reference: "PT-1001" }));
  const unknown = await lookup(request({ ...details, reference: "PT-9999" }));
  expect([bad.status, unknown.status]).toEqual([404, 404]);
  expect(await bad.text()).toBe(await unknown.text());
  expect((await lookup(request({}))).status).toBe(400);
});
it("rolls back if history insertion fails", async () => {
  await db.$executeRawUnsafe(
    "CREATE TRIGGER reject_event BEFORE INSERT ON OrderHistory BEGIN SELECT RAISE(ABORT, 'forced'); END",
  );
  const result = await change(advance, "PT-1002");
  expect(result.status).toBe(500);
  expect(await result.text()).not.toContain("forced");
  expect(await read("PT-1002")).toMatchObject({
    stage: "DOCS_CHECKED",
    version: 0,
    history: [],
  });
});
