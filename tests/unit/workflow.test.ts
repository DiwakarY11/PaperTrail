import { it, expect } from "vitest";
import { active, steps, orderSchema } from "@/lib/domain/order";
import { mutation, transition } from "@/lib/domain/transitions";
import { priorities } from "@/lib/domain/priority";
import { assess } from "@/lib/domain/deadlines";
import data from "../../data/orders.json";
import { APP_TODAY as today } from "@/lib/config";
const advance = { actor: "Sam", version: 0, action: "ADVANCE" } as const;
const hold = { ...advance, action: "HOLD", reason: "  scan " } as const;
const resume = { ...advance, action: "RESUME" } as const;
it.each(active)("advances or pauses %s", (stage) => {
  const order = { stage, heldFrom: null };
  expect(transition(order, advance).stage).toBe(
    steps[steps.indexOf(stage) + 1],
  );
  const paused = transition(order, hold);
  expect(paused).toEqual({
    stage: "ON_HOLD",
    heldFrom: stage,
    holdReason: "scan",
  });
  expect(transition(paused, resume)).toEqual({ ...order, holdReason: null });
  expect(() => transition(order, resume)).toThrow();
});
it.each([advance, hold, resume])("rejects $action on delivered", (input) =>
  expect(() =>
    transition({ stage: "DELIVERED", heldFrom: null }, input),
  ).toThrow(),
);
it.each([advance, hold])("rejects $action on held", (input) =>
  expect(() =>
    transition({ stage: "ON_HOLD", heldFrom: "ISSUED" }, input),
  ).toThrow(),
);
it.each([null, "ON_HOLD", "DELIVERED", "bogus"])(
  "rejects invalid origin %s",
  (heldFrom) =>
    expect(() => transition({ stage: "ON_HOLD", heldFrom }, resume)).toThrow(),
);
it.each([
  { actor: undefined },
  { actor: " " },
  { action: "BACK" },
  { stage: "DELIVERED" },
  { stage: "RECEIVED" },
  { action: "HOLD" },
  { action: "HOLD", reason: "   " },
  { version: -1 },
  { stageSince: today },
])("rejects bad payload %j", (extra) =>
  expect(mutation.safeParse({ ...advance, ...extra }).success).toBe(false),
);
const rows = data.map((o) =>
  assess({ ...orderSchema.parse(o), version: 0 }, today),
);
it("orders the first ten by effective date with stable ties", () => {
  for (const list of [rows, rows.slice().reverse()]) {
    const queue = priorities(list, today);
    expect(queue.map((o) => o.reference)).toEqual(
      [9, 1, 12, 10, 2, 3, 7, 8, 11, 6].map((n) => "PT-" + (1000 + n)),
    );
    expect(queue[0].suggestion).toContain("missing");
    expect(queue[6].effective).toBe("2027-01-12");
    expect(queue[1].effective).toBe(queue[1].due);
  }
});
it("breaks ties by actionability before age, excludes delivered and handles short lists", () => {
  const held = { ...rows[8], effective: rows[0].effective };
  expect(
    priorities([held, rows[4], rows[0]], today).map((o) => o.reference),
  ).toEqual(["PT-1001", "PT-1009"]);
  expect(priorities([], today)).toEqual([]);
});
