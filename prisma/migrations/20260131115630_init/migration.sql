-- CreateTable
CREATE TABLE "webhook_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "source" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "payload" TEXT NOT NULL,
    "receivedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uniqueKey" TEXT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_uniqueKey_key" ON "webhook_events"("uniqueKey");

-- CreateIndex
CREATE INDEX "idx_received_at_id" ON "webhook_events"("receivedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "idx_source_event" ON "webhook_events"("source", "event");
