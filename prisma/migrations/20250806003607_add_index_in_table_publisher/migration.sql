-- CreateIndex
CREATE INDEX "publishers_name_idx" ON "public"."publishers"("name");

-- CreateIndex
CREATE INDEX "publishers_createdAt_idx" ON "public"."publishers"("createdAt");

-- CreateIndex
CREATE INDEX "publishers_name_createdAt_idx" ON "public"."publishers"("name", "createdAt");
