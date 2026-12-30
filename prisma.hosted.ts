import { defineConfig } from "prisma/config";

const url = process.env.PAPERTRAIL_DB;
if (!url) throw new Error("Set PAPERTRAIL_DB to a persistent SQLite file.");

export default defineConfig({
  engine: "classic",
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url },
});
