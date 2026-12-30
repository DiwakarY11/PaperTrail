import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import data from "../data/orders.json";
import { orderSchema } from "../src/lib/domain/order";

export async function seed(client: PrismaClient, workspace = "") {
  const rows = z.array(orderSchema).parse(data);
  if (new Set(rows.map((o) => o.reference)).size !== rows.length)
    throw new Error("Duplicate order reference");
  await client.$transaction(
    rows.map((create) =>
      client.order.upsert({
        where: {
          workspace_reference: { workspace, reference: create.reference },
        },
        create: { ...create, workspace },
        update: {},
      }),
    ),
  );
  return client.order.count({ where: { workspace } });
}
