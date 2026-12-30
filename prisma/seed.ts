import { db } from "../src/lib/db";
import { seed } from "./import";
seed(db)
  .then((count) => console.log(count, "orders in database"))
  .finally(() => db.$disconnect());
