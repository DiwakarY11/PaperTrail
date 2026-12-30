-- Existing orders stay in the original local workspace.
ALTER TABLE "Order" ADD COLUMN "workspace" TEXT NOT NULL DEFAULT '';
CREATE UNIQUE INDEX "Order_workspace_reference_key" ON "Order"("workspace","reference");
DROP INDEX "Order_reference_key";
