import Shell from "@/components/shell";
import Dashboard from "@/components/dashboard";
import { allOrders } from "@/lib/services/orders";
export const dynamic = "force-dynamic";
export default async function Home() {
  return (
    <Shell>
      <h1>Orders</h1>
      <p>Manage document requests and monitor deadlines.</p>
      <Dashboard rows={await allOrders()} />
    </Shell>
  );
}
