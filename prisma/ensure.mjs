import { openSync, closeSync } from "node:fs";
// Some SQLite engine versions require the file to exist before migrate deploy.
closeSync(openSync(new URL("./dev.db", import.meta.url), "a"));
