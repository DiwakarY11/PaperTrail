import { openSync, closeSync } from "node:fs";
import { isAbsolute } from "node:path";

const url = process.env.PAPERTRAIL_DB;
if (!url?.startsWith("file:") || !isAbsolute(url.slice(5))) {
  throw new Error(
    "Set PAPERTRAIL_DB to an absolute file: path on a mounted volume.",
  );
}
// Never create a missing mount directory on the ephemeral application disk.
closeSync(openSync(url.slice(5), "a"));
