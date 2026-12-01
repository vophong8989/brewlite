-- LOCAL SANDBOX ONLY; not the official migration owned by Phong.
BEGIN;
ALTER TABLE "Order" ADD COLUMN "subtotal" INTEGER;
UPDATE "Order" SET "subtotal" = "totalAmount" + "discountAmount";
ALTER TABLE "Order" ALTER COLUMN "subtotal" SET NOT NULL;
CREATE INDEX "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt");
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");
CREATE INDEX "Order_status_expiresAt_idx" ON "Order"("status", "expiresAt");
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");
COMMIT;
