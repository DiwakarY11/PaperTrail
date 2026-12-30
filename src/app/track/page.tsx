"use client";
import { useState } from "react";
import { Brand, Progress, names, date } from "@/components/shared";
import type { Tracking } from "@/lib/services/orders";
import { Search } from "lucide-react";
const message = {
  RECEIVED: "We’ve received your application and will review your documents.",
  DOCS_CHECKED:
    "Your documents have been reviewed and are ready for submission.",
  SUBMITTED: "Your application has been submitted and is being processed.",
  ISSUED: "Your document has been issued and is being prepared for delivery.",
  DELIVERED: "Your document has been delivered.",
  ON_HOLD:
    "Your application is temporarily paused. Please contact our support team if you need assistance.",
};
export default function Track() {
  const [result, setResult] = useState<Tracking | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setResult(null);
    setError("");
    try {
      const res = await fetch("/api/tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) setResult(data);
      else setError(data.error);
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="max-w-xl mx-auto px-4 py-9 sm:py-14">
      <Brand />
      <section className="panel p-6 sm:p-8 mt-6">
        <h1>Track your document</h1>
        <p>
          Enter your order reference and email address to check your application
          status.
        </p>
        <form
          className="grid gap-4 mt-6"
          onSubmit={submit}
          onChange={() => {
            setResult(null);
            setError("");
          }}
        >
          <label>
            Order reference
            <input
              required
              name="reference"
              pattern="\s*[Pp][Tt]-[0-9]{1,12}\s*"
              title="Use the reference on your receipt, such as PT-1003"
              placeholder="PT-1003"
            />
          </label>
          <label>
            Email address
            <input
              required
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
            />
          </label>
          <button className="btn primary" disabled={busy}>
            <Search />
            {busy ? "Checking…" : "Track order"}
          </button>
          {error && (
            <p role="alert" className="text-red-800">
              {error}
            </p>
          )}
        </form>
      </section>
      {result && (
        <section role="status" className="panel mt-4 p-6 sm:p-8">
          <h2>
            {result.reference} · {names[result.service]}
          </h2>
          <b>
            {result.stage === "ON_HOLD"
              ? "Temporarily paused"
              : names[result.stage]}
          </b>
          <p>{message[result.stage]}</p>
          <dl className="flex gap-6 my-5">
            <div>
              <dt>Received</dt>
              <dd>{date(result.receivedOn)}</dd>
            </div>
            {result.expected && (
              <div>
                <dt>Expected completion</dt>
                <dd>{date(result.expected)}</dd>
              </div>
            )}
          </dl>
          {result.delayed && (
            <p className="warning mb-4">
              Processing is taking longer than expected. We don’t have a new
              completion date yet.
            </p>
          )}
          <Progress stage={result.stage} origin={result.pausedAt} />
        </section>
      )}
    </main>
  );
}
