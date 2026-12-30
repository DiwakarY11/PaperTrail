import { z } from "zod";
import { targets, type Order, type Stage } from "./order";
const day = 86400000;
function utc(date: string) {
  return Date.parse(z.iso.date().parse(date) + "T00:00:00Z");
}
function iso(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}
export function isWorkingDay(date: string) {
  return ![0, 6].includes(new Date(utc(date)).getUTCDay());
}
export function addWorkingDays(start: string, count: number) {
  let time = utc(start);
  if (!Number.isSafeInteger(count) || count < 0)
    throw new RangeError("Invalid working day count");
  while (count > 0) {
    time += day;
    if (isWorkingDay(iso(time))) count--;
  }
  return iso(time);
}
export function calculateDueDate(order: Pick<Order, "service" | "receivedOn">) {
  return addWorkingDays(order.receivedOn, targets[order.service]);
}
export function getWorkingDaysRemaining(today: string, due: string): number {
  if (today > due) return -getWorkingDaysRemaining(due, today);
  let count = 0;
  const end = utc(due);
  for (let t = utc(today) + day; t <= end; t += day)
    if (isWorkingDay(iso(t))) count++;
  return count;
}
export function getOrderRisk(
  stage: Stage,
  due: string,
  today: string,
): "DELIVERED" | "LATE" | "AT_RISK" | "ON_TRACK" {
  utc(due);
  utc(today);
  if (stage === "DELIVERED") return "DELIVERED";
  if (due < today) return "LATE";
  return due <= addWorkingDays(today, 2) ? "AT_RISK" : "ON_TRACK";
}
export function describeDeadline(due: string, today: string) {
  if (due === today) return "Due today";
  if (utc(due) - utc(today) === day) return "Due tomorrow";
  const count = Math.abs(getWorkingDaysRemaining(today, due));
  if (!count) return due < today ? "Past due" : "Upcoming";
  const span = count + " working day" + (count === 1 ? "" : "s");
  return due < today ? span + " overdue" : "Due in " + span;
}
export function assess(order: Order & { version: number }, today: string) {
  const due = calculateDueDate(order);
  const risk: ReturnType<typeof getOrderRisk> = getOrderRisk(
    order.stage,
    due,
    today,
  );
  const early = !!order.neededBy && order.neededBy < due;
  return {
    ...order,
    due,
    risk,
    early,
    effective: early ? order.neededBy! : due,
    relative: risk === "DELIVERED" ? "Completed" : describeDeadline(due, today),
  };
}
export type Row = ReturnType<typeof assess>;
export function summary(rows: Row[]) {
  const count = (risk: Row["risk"]) =>
    rows.filter((o) => o.risk === risk).length;
  return {
    total: rows.length,
    open: rows.length - count("DELIVERED"),
    late: count("LATE"),
    risk: count("AT_RISK"),
    onTrack: count("ON_TRACK"),
    held: rows.filter((o) => o.stage === "ON_HOLD").length,
    delivered: count("DELIVERED"),
  };
}
