"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { advanceLabel } from "@/lib/domain/transitions";
import type { Stage } from "@/lib/domain/order";
export default function Actions({
  stage,
  reference,
  version,
}: {
  stage: Stage;
  reference: string;
  version: number;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [actor, setActor] = useState(() =>
    typeof window === "undefined"
      ? ""
      : (localStorage.getItem("operator") ?? ""),
  );
  const [hold, setHold] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const action = stage === "ON_HOLD" ? "RESUME" : hold ? "HOLD" : "ADVANCE";
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setSuccess("");
    setError("");
    if (!actor.trim()) return setError("Enter your name.");
    if (action === "HOLD" && !reason.trim())
      return setError("Enter a reason for the hold.");
    if (
      action === "ADVANCE" &&
      stage === "ISSUED" &&
      !confirm("Confirm delivery? This completes the order permanently.")
    )
      return;
    start(async () => {
      try {
        const response = await fetch("/api/orders/" + reference + "/actions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            actor,
            version,
            reason: action === "HOLD" ? reason : undefined,
          }),
        });
        if (!response.ok) {
          setError((await response.json()).error);
          if (response.status === 409) {
            setHold(false);
            router.refresh();
          }
          return;
        }
        setHold(false);
        setReason("");
        setSuccess("Order updated.");
        router.refresh();
      } catch {
        setError(
          "Could not confirm the update. Reload to check the current stage.",
        );
      }
    });
  }
  return (
    <section className="panel p-6">
      <h2>{stage === "DELIVERED" ? "Order complete" : "Update order"}</h2>
      {success && (
        <p role="status" className="text-emerald-800 mb-3">
          {success}
        </p>
      )}
      {error && (
        <p role="alert" className="text-red-800 mb-3">
          {error}
        </p>
      )}
      {stage === "DELIVERED" ? (
        <p>Delivered orders are final.</p>
      ) : (
        <form onSubmit={submit}>
          <fieldset className="grid gap-4" disabled={pending}>
            <label>
              Operator name
              <input
                required
                maxLength={80}
                autoComplete="name"
                placeholder="Your full name"
                value={actor}
                onChange={(e) => {
                  setActor(e.target.value);
                  localStorage.setItem("operator", e.target.value);
                  setSuccess("");
                }}
              />
            </label>
            {action === "HOLD" && (
              <label>
                Hold reason
                <textarea
                  required
                  maxLength={500}
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
            )}
            <button className="btn primary">
              {pending
                ? "Saving…"
                : stage === "ON_HOLD"
                  ? "Resume processing"
                  : hold
                    ? "Confirm hold"
                    : advanceLabel[stage]}
            </button>
            {stage !== "ON_HOLD" && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setHold(!hold);
                  setError("");
                  setSuccess("");
                }}
              >
                {hold ? "Cancel" : "Put on hold"}
              </button>
            )}
          </fieldset>
        </form>
      )}
    </section>
  );
}
