import { db } from "../src/lib/db";
import { seed } from "./import";
import { publicDemo, sampleWorkspace } from "../src/lib/demo";
seed(db, publicDemo ? sampleWorkspace : "")
  .then((count) => console.log(count, "orders in database"))
  .finally(() => db.$disconnect());
