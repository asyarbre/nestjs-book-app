-- CreateIndex
CREATE INDEX "books_title_idx" ON "public"."books"("title");

-- CreateIndex
CREATE INDEX "books_createdAt_idx" ON "public"."books"("createdAt");

-- CreateIndex
CREATE INDEX "books_title_createdAt_idx" ON "public"."books"("title", "createdAt");
