"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Inbox,
  ClockAlert,
  TriangleAlert,
  CirclePause,
  CircleCheck,
  Search,
  ChevronRight,
  ArrowDownNarrowWide,
} from "lucide-react";
import { stages } from "@/lib/domain/order";
import { summary, type Row } from "@/lib/domain/deadlines";
import { Badge, Needed, names, date } from "./shared";

const cards = [
  ["open", "Open orders", Inbox, "SUBMITTED"],
  ["late", "Late", ClockAlert, "LATE"],
  ["risk", "At risk", TriangleAlert, "AT_RISK"],
  ["held", "On hold", CirclePause, "ON_HOLD"],
  ["delivered", "Delivered", CircleCheck, "DELIVERED"],
] as const;
const risks = ["LATE", "AT_RISK", "ON_TRACK", "DELIVERED"] as const;

export default function Dashboard({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const totals = summary(rows);
  const [stage, setStage] = useState("");
  const [risk, setRisk] = useState("");
  const [query, setQuery] = useState("");
  const matches = rows
    .filter(
      (o) =>
        (!stage ||
          (stage === "OPEN" ? o.stage !== "DELIVERED" : o.stage === stage)) &&
        (!risk || o.risk === risk) &&
        (o.reference + " " + o.customerName)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(a.stage === "DELIVERED") - Number(b.stage === "DELIVERED") ||
        a.due.localeCompare(b.due),
    );
  function clear() {
    setStage("");
    setRisk("");
    setQuery("");
  }
  return (
    <>
      <section className="cards" aria-label="Order totals">
        {cards.map(([key, label, Icon, tone]) => {
          const byStage = key === "open" || key === "held";
          const value = key === "open" ? "OPEN" : tone;
          const pressed = (byStage ? stage : risk) === value;
          return (
            <button
              key={key}
              className="panel stat"
              aria-pressed={pressed}
              onClick={() => {
                if (byStage) {
                  setStage(pressed ? "" : value);
                  setRisk("");
                } else {
                  setRisk(pressed ? "" : value);
                  setStage("");
                }
              }}
            >
              <span>
                {label}
                <strong>{totals[key]}</strong>
              </span>
              <span className={"tile " + tone}>
                <Icon size={21} />
              </span>
            </button>
          );
        })}
      </section>
      <section className="panel overflow-hidden">
        <div className="tools">
          <label className="search">
            <Search size={18} />
            <input
              type="search"
              aria-label="Search orders"
              placeholder="Search by reference or customer"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Stage"
            value={stage}
            onChange={(e) => setStage(e.target.value)}
          >
            <option value="">All stages</option>
            <option value="OPEN">Open orders</option>
            {stages.map((s) => (
              <option key={s} value={s}>
                {names[s]}
              </option>
            ))}
          </select>
          <select
            aria-label="Deadline status"
            value={risk}
            onChange={(e) => setRisk(e.target.value)}
          >
            <option value="">All deadlines</option>
            {risks.map((r) => (
              <option key={r} value={r}>
                {names[r]}
              </option>
            ))}
          </select>
          {(query || stage || risk) && (
            <button className="link" onClick={clear}>
              Clear filters
            </button>
          )}
          <span role="status" className="ml-auto">
            {matches.length} of {rows.length} orders
          </span>
        </div>
        <div className="overflow-x-auto">
          <table aria-label="Orders">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Customer</th>
                <th>Service</th>
                <th>Stage</th>
                <th>Received</th>
                <th aria-sort="ascending">
                  Due date <ArrowDownNarrowWide size={14} />
                </th>
                <th>Deadline status</th>
                <th>Needed by</th>
                <th>
                  <span className="sr-only">Details</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {matches.map((o) => {
                const href = "/orders/" + o.reference;
                return (
                  <tr
                    key={o.reference}
                    onClick={(e) => {
                      if (!(e.target as Element).closest("a"))
                        router.push(href);
                    }}
                  >
                    <td>
                      <Link href={href}>{o.reference}</Link>
                    </td>
                    <td>
                      <b>{o.customerName}</b>
                    </td>
                    <td>{names[o.service]}</td>
                    <td>
                      <Badge value={o.stage} />
                    </td>
                    <td>{date(o.receivedOn)}</td>
                    <td>
                      {date(o.due)}
                      <small>{o.relative}</small>
                    </td>
                    <td>
                      <Badge value={o.risk} />
                    </td>
                    <td>
                      <Needed row={o} />
                    </td>
                    <td>
                      <Link aria-label={"Open " + o.reference} href={href}>
                        <ChevronRight size={17} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!matches.length && (
          <div className="p-10 text-center">
            <h2>No matching orders</h2>
            <p>Try a different name, reference or filter.</p>
          </div>
        )}
      </section>
    </>
  );
}
