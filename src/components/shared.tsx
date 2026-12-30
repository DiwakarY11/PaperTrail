import { Files, Check, Pause, AlertTriangle } from "lucide-react";
import { steps, type Stage } from "@/lib/domain/order";
import type { Row } from "@/lib/domain/deadlines";
export const names = {
  POLICE_CERT: "Police certificate",
  FINGERPRINT: "Fingerprinting",
  APOSTILLE: "Apostille",
  RECEIVED: "Received",
  DOCS_CHECKED: "Documents checked",
  SUBMITTED: "Submitted",
  ISSUED: "Issued",
  ON_HOLD: "On hold",
  DELIVERED: "Delivered",
  LATE: "Late",
  AT_RISK: "At risk",
  ON_TRACK: "On track",
};
export function date(value: string | null, long = false) {
  return value
    ? new Date(value + "T00:00Z").toLocaleDateString("en-GB", {
        timeZone: "UTC",
        day: "numeric",
        month: long ? "long" : "short",
        year: "numeric",
      })
    : "—";
}
export function Brand() {
  return (
    <span className="brand">
      <span>
        <Files size={22} />
      </span>
      PaperTrail
    </span>
  );
}
export function Badge({ value }: { value: Stage | Row["risk"] }) {
  return (
    <span className={"badge " + value}>
      {value === "ON_HOLD" ? (
        <Pause size={12} fill="currentColor" />
      ) : value === "DELIVERED" ? (
        <Check size={13} />
      ) : (
        <i />
      )}
      {names[value]}
    </span>
  );
}
export function Needed({ row }: { row: Row }) {
  return (
    <span className={row.early && row.stage !== "DELIVERED" ? "warning" : ""}>
      {date(row.neededBy)}
      {row.early && row.stage !== "DELIVERED" && (
        <small>
          <AlertTriangle size={12} /> Before deadline
        </small>
      )}
    </span>
  );
}
export function Progress({
  stage,
  origin,
}: {
  stage: Stage;
  origin: Stage | null;
}) {
  const current = steps.findIndex((s) => s === (origin ?? stage));
  return (
    <>
      <ol className="progress">
        {steps.map((s, i) => (
          <li
            key={s}
            aria-current={i === current ? "step" : undefined}
            className={i <= current ? "reached" : ""}
          >
            <span>
              {i === current && origin ? (
                <Pause size={14} />
              ) : i < current || stage === "DELIVERED" ? (
                <Check size={16} />
              ) : (
                i + 1
              )}
            </span>
            {names[s]}
          </li>
        ))}
      </ol>
      {origin && <p className="mt-3 text-center">Paused at {names[origin]}</p>}
    </>
  );
}
