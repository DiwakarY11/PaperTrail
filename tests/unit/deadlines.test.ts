import { it, expect } from "vitest";
import data from "../../data/orders.json";
import { orderSchema } from "@/lib/domain/order";
import { APP_TODAY as today } from "@/lib/config";
import {
  addWorkingDays,
  assess,
  summary,
  describeDeadline,
  getOrderRisk,
} from "@/lib/domain/deadlines";
it.each([
  ["2027-01-11", 1, "2027-01-12"],
  ["2027-01-08", 1, "2027-01-11"],
  ["2027-01-09", 1, "2027-01-11"],
  ["2027-01-10", 1, "2027-01-11"],
  ["2026-12-31", 2, "2027-01-04"],
  ["2024-02-28", 1, "2024-02-29"],
  ["2024-02-29", 1, "2024-03-01"],
] as const)("counts from %s", (start, n, due) =>
  expect(addWorkingDays(start, n)).toBe(due),
);
it("rejects invalid dates and durations", () => {
  expect(() => addWorkingDays("2027-02-29", 1)).toThrow();
  expect(() => addWorkingDays(today, -1)).toThrow();
});
it("uses working days across a weekend", () => {
  expect(getOrderRisk("ON_HOLD", "2027-01-12", "2027-01-08")).toBe("AT_RISK");
  expect(getOrderRisk("ISSUED", "2027-01-13", "2027-01-08")).toBe("ON_TRACK");
  expect(describeDeadline("2027-01-08", today)).toBe("1 working day overdue");
  expect(describeDeadline(today, today)).toBe("Due today");
  expect(describeDeadline("2027-01-12", today)).toBe("Due tomorrow");
});
const rows = data.map((raw) =>
  assess({ ...orderSchema.parse(raw), version: 0 }, today),
);
it("matches every reference, service target and deadline status", () => {
  expect(rows.map((o) => [o.reference, o.due, o.risk])).toEqual([
    ["PT-1001", "2027-01-07", "LATE"],
    ["PT-1002", "2027-01-11", "AT_RISK"],
    ["PT-1003", "2027-01-12", "AT_RISK"],
    ["PT-1004", "2027-01-18", "ON_TRACK"],
    ["PT-1005", "2026-12-30", "DELIVERED"],
    ["PT-1006", "2027-01-15", "ON_TRACK"],
    ["PT-1007", "2027-01-13", "AT_RISK"],
    ["PT-1008", "2027-01-13", "AT_RISK"],
    ["PT-1009", "2027-01-06", "LATE"],
    ["PT-1010", "2027-01-08", "LATE"],
    ["PT-1011", "2027-01-22", "ON_TRACK"],
    ["PT-1012", "2027-01-08", "LATE"],
  ]);
  expect(summary(rows)).toEqual({
    total: 12,
    open: 11,
    late: 4,
    risk: 4,
    onTrack: 3,
    held: 2,
    delivered: 1,
  });
});
