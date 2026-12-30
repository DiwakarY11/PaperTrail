import Shell from "@/components/shell";
import { Badge, date } from "@/components/shared";
import { allOrders } from "@/lib/services/orders";
import { APP_TODAY } from "@/lib/config";
import { priorities } from "@/lib/domain/priority";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function Queue() {
  const rows = priorities(await allOrders(), APP_TODAY);
  return (
    <Shell queue>
      <h1>Today’s priorities</h1>
      <p className="max-w-3xl">
        Up to 10 open orders, earliest service or customer deadline first. Ties
        favor active orders, then the longest time in stage, then reference.
        Review holds to unblock work.
      </p>
      <section className="mt-6 panel overflow-x-auto">
        <table aria-label="Today's priorities">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Order</th>
              <th>Stage</th>
              <th>Effective deadline</th>
              <th>Why it’s here</th>
              <th>Next action</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.reference}>
                <td>{i + 1}</td>
                <td>
                  <b>{row.reference}</b>
                  <small>{row.customerName}</small>
                </td>
                <td>
                  <Badge value={row.stage} />
                </td>
                <td>{date(row.effective)}</td>
                <td>
                  {row.reason}
                  <small>In stage since {date(row.stageSince)}</small>
                </td>
                <td>{row.suggestion}</td>
                <td>
                  <Link
                    aria-label={"Open " + row.reference}
                    href={"/orders/" + row.reference}
                  >
                    Open order →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="p-6">No open orders today.</p>}
      </section>
    </Shell>
  );
}
