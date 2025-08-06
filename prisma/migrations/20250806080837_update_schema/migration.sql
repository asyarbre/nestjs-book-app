/*
  Warnings:

  - A unique constraint covering the columns `[book_id]` on the table `BookDetail` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "BookDetail_book_id_key" ON "public"."BookDetail"("book_id");
