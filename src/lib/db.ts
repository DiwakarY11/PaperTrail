import { PrismaClient } from "@prisma/client";
const globalDb = globalThis as typeof globalThis & { paperDb?: PrismaClient };
export const db =
  globalDb.paperDb ??
  new PrismaClient({ datasourceUrl: process.env.PAPERTRAIL_DB });
if (process.env.NODE_ENV !== "production") globalDb.paperDb = db;
