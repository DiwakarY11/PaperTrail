CREATE TABLE "Order" (
 "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
 "reference" TEXT NOT NULL,
 "customerName" TEXT NOT NULL,
 "email" TEXT NOT NULL,
 "service" TEXT NOT NULL CHECK (service IN ('POLICE_CERT','APOSTILLE','FINGERPRINT')),
 "receivedOn" TEXT NOT NULL,
 "stage" TEXT NOT NULL CHECK (stage IN ('RECEIVED','DOCS_CHECKED','SUBMITTED','ISSUED','DELIVERED','ON_HOLD')),
 "stageSince" TEXT NOT NULL,
 "neededBy" TEXT,
 "heldFrom" TEXT,
 "holdReason" TEXT,
 "version" INTEGER NOT NULL DEFAULT 0 CHECK(version >= 0),
 "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" DATETIME NOT NULL,
 CHECK ((stage = 'ON_HOLD' AND heldFrom IS NOT NULL AND heldFrom IN ('RECEIVED','DOCS_CHECKED','SUBMITTED','ISSUED'))
 OR (stage <> 'ON_HOLD' AND heldFrom IS NULL AND holdReason IS NULL))
);
CREATE UNIQUE INDEX "Order_reference_key" ON "Order"("reference");
CREATE INDEX "Order_stage_idx" ON "Order"("stage");

CREATE TABLE "OrderHistory" (
 "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
 "orderId" INTEGER NOT NULL REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "action" TEXT NOT NULL CHECK(action IN ('ADVANCE','HOLD','RESUME')),
 "previousStage" TEXT NOT NULL,
 "newStage" TEXT NOT NULL,
 "actor" TEXT NOT NULL CHECK(length(trim(actor)) > 0),
 "reason" TEXT,
 "changedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK(action <> 'HOLD' OR (reason IS NOT NULL AND length(trim(reason)) > 0))
);
CREATE INDEX "OrderHistory_orderId_id_idx" ON "OrderHistory"("orderId","id");
