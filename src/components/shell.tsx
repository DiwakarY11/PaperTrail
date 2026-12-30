import Link from "next/link";
import {
  CalendarDays,
  ListChecks,
  LayoutList,
  ArrowUpRight,
} from "lucide-react";
import { APP_TODAY } from "@/lib/config";
import { publicDemo } from "@/lib/demo";
import { Brand, date } from "./shared";
export default function Shell({
  children,
  queue = false,
}: {
  children: React.ReactNode;
  queue?: boolean;
}) {
  return (
    <>
      <header>
        <div className="wrap bar">
          <Brand />
          <nav>
            <Link aria-current={!queue ? "page" : undefined} href="/">
              <LayoutList />
              All orders
            </Link>
            <Link aria-current={queue ? "page" : undefined} href="/priorities">
              <ListChecks />
              Today’s priorities
            </Link>
            <Link href="/track">
              Customer tracking
              <ArrowUpRight />
            </Link>
          </nav>
          <span className="calendar">
            <CalendarDays />
            Business date <b>{date(APP_TODAY)}</b>
          </span>
        </div>
      </header>
      <main className="wrap">
        {publicDemo && (
          <p className="mb-3 text-sm">
            Sample data · Changes are visible in this browser for up to 24
            hours. Use fictional names and notes.
          </p>
        )}
        {children}
      </main>
    </>
  );
}
