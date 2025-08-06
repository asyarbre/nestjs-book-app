-- DropForeignKey
ALTER TABLE "public"."BookAuthor" DROP CONSTRAINT "BookAuthor_author_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."BookAuthor" DROP CONSTRAINT "BookAuthor_book_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."BookCategory" DROP CONSTRAINT "BookCategory_book_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."BookCategory" DROP CONSTRAINT "BookCategory_category_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."BookDetail" DROP CONSTRAINT "BookDetail_book_id_fkey";

-- AddForeignKey
ALTER TABLE "public"."BookDetail" ADD CONSTRAINT "BookDetail_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."BookAuthor" ADD CONSTRAINT "BookAuthor_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "public"."authors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."BookAuthor" ADD CONSTRAINT "BookAuthor_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."BookCategory" ADD CONSTRAINT "BookCategory_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."BookCategory" ADD CONSTRAINT "BookCategory_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;
