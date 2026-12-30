import type { Row } from "./deadlines";
const suggestions = {
  RECEIVED: "Review documents",
  DOCS_CHECKED: "Submit application",
  SUBMITTED: "Check with issuer",
  ISSUED: "Arrange delivery",
  ON_HOLD: "Review blocker",
};
export function priorities(rows: Row[], today: string) {
  return rows
    .filter((o) => o.stage !== "DELIVERED")
    .sort(
      (a, b) =>
        a.effective.localeCompare(b.effective) ||
        Number(a.stage === "ON_HOLD") - Number(b.stage === "ON_HOLD") ||
        a.stageSince.localeCompare(b.stageSince) ||
        a.reference.localeCompare(b.reference),
    )
    .slice(0, 10)
    .map((o) => {
      const source = o.early ? "Customer request" : "Service deadline";
      const timing =
        o.effective < today
          ? "past due"
          : o.effective === today
            ? "due today"
            : "upcoming";
      const suggestion =
        o.stage === "ON_HOLD" && !o.holdReason
          ? "Investigate missing hold reason"
          : o.stage === "DELIVERED"
            ? ""
            : suggestions[o.stage];
      return { ...o, reason: source + " · " + timing, suggestion };
    });
}
