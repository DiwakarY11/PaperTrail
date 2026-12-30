import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
export function temporaryDatabase() {
  const directory = mkdtempSync(join(tmpdir(), "papertrail-"));
  const path = join(directory, "test.db");
  const sqlite = new DatabaseSync(path);
  for (const folder of readdirSync("prisma/migrations", { withFileTypes: true })
    .filter((f) => f.isDirectory())
    .map((f) => f.name)
    .sort()) {
    sqlite.exec(
      readFileSync(join("prisma/migrations", folder, "migration.sql"), "utf8"),
    );
  }
  sqlite.close();
  return { directory, url: "file:" + path.replaceAll("\\", "/") };
}
