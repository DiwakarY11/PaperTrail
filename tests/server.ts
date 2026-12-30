import { PrismaClient } from "@prisma/client";
import { spawn } from "node:child_process";
import { temporaryDatabase } from "./database";
import { seed } from "../prisma/import";
import { sampleWorkspace } from "../src/lib/demo";
async function start() {
  const { url } = temporaryDatabase();
  const client = new PrismaClient({ datasourceUrl: url });
  await seed(client, sampleWorkspace);
  await client.$disconnect();
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      "3281",
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        PAPERTRAIL_DB: url,
        APP_TODAY: "2027-01-11",
        PAPERTRAIL_PUBLIC_DEMO: "1",
      },
    },
  );
  server.on("exit", (code) => process.exit(code ?? 1));
}
start();
