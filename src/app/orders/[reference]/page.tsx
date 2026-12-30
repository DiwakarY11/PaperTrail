import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Shell from "@/components/shell";
import Actions from "@/components/actions";
import { Badge, Progress, Needed, date, names } from "@/components/shared";
import { detail } from "@/lib/services/orders";
import type { Stage } from "@/lib/domain/order";
export default async function OrderPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const row = await detail((await params).reference);
  if (!row) notFound();
  return (
    <Shell>
      <Link href="/" className="link w-fit mb-5">
        <ArrowLeft /> All orders
      </Link>
      <div className="flex items-center gap-3 mb-4">
        <h1>{row.reference}</h1>
        <Badge value={row.stage} />
        <Badge value={row.risk} />
      </div>
      <div className="grid lg:grid-cols-[1fr_340px] items-start gap-5">
        <section className="panel p-6">
          <h2>{row.customerName}</h2>
          <p>{row.email}</p>
          <dl className="my-6 grid grid-cols-2 sm:grid-cols-3 gap-5">
            <div>
              <dt>Service</dt>
              <dd>{names[row.service]}</dd>
            </div>
            <div>
              <dt>Received</dt>
              <dd>{date(row.receivedOn)}</dd>
            </div>
            <div>
              <dt>Stage since</dt>
              <dd>{date(row.stageSince)}</dd>
            </div>
            <div>
              <dt>Service deadline</dt>
              <dd>
                {date(row.due)}
                <small>{row.relative}</small>
              </dd>
            </div>
            <div>
              <dt>Needed by</dt>
              <dd>
                <Needed row={row} />
              </dd>
            </div>
          </dl>
          {row.stage === "ON_HOLD" && (
            <div className="ON_HOLD p-4 rounded-lg mb-5 break-words">
              Hold reason · {row.holdReason ?? "No reason recorded"}
            </div>
          )}
          <Progress stage={row.stage} origin={row.heldFrom} />
        </section>
        <Actions
          reference={row.reference}
          stage={row.stage}
          version={row.version}
        />
        <section className="panel p-6">
          <h2>Activity history</h2>
          <ol className="timeline">
            <li>
              Imported in stage{" "}
              <b>
                {names[(row.history[0]?.previousStage ?? row.stage) as Stage]}
              </b>
              <small>Earlier activity unavailable</small>
            </li>
            {row.history.map((event) => (
              <li key={event.id}>
                <b>{event.actor}</b>{" "}
                {event.action === "HOLD"
                  ? "placed the order on hold"
                  : event.action === "RESUME"
                    ? "resumed processing"
                    : "advanced the order"}
                .
                <p>
                  {names[event.previousStage as Stage]} →{" "}
                  {names[event.newStage as Stage]}
                </p>
                {event.reason && <p>Reason · {event.reason}</p>}
                <small>
                  <time dateTime={event.changedAt.toISOString()}>
                    {event.changedAt.toLocaleString("en-GB", {
                      timeZone: "UTC",
                      dateStyle: "medium",
                      timeStyle: "medium",
                    })}{" "}
                    UTC
                  </time>
                </small>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </Shell>
  );
}
