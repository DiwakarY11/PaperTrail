import { z } from "zod";
export const active = [
  "RECEIVED",
  "DOCS_CHECKED",
  "SUBMITTED",
  "ISSUED",
] as const;
export const steps = [...active, "DELIVERED"] as const;
export const stages = [...steps, "ON_HOLD"] as const;
export const targets = {
  POLICE_CERT: 10,
  APOSTILLE: 7,
  FINGERPRINT: 3,
} as const;
export const lookup = z.strictObject({
  reference: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^PT-\d{1,12}$/),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
});
export const orderSchema = lookup
  .extend({
    customerName: z.string().trim().min(1).max(150),
    service: z.enum(targetKeys()),
    receivedOn: z.iso.date(),
    stage: z.enum(stages),
    stageSince: z.iso.date(),
    neededBy: z.iso.date().nullable(),
    heldFrom: z.enum(active).nullable(),
    holdReason: z.string().trim().min(1).max(500).nullable(),
  })
  .refine(
    (o) =>
      o.stageSince >= o.receivedOn &&
      (o.stage === "ON_HOLD" ? !!o.heldFrom : !o.heldFrom && !o.holdReason),
  );
function targetKeys() {
  return Object.keys(targets) as (keyof typeof targets)[];
}
export type Order = z.infer<typeof orderSchema>;
export type Stage = Order["stage"];
