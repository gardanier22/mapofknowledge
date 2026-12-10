-- CreateEnum
CREATE TYPE "PlaceType" AS ENUM ('COUNTRY', 'TERRITORY', 'SUBDIVISION');

-- CreateTable
CREATE TABLE "places" (
    "code" VARCHAR(10) NOT NULL,
    "name" TEXT NOT NULL,
    "type" "PlaceType" NOT NULL,
    "parent_code" VARCHAR(10),
    "sovereign_code" VARCHAR(10),
    "continent" TEXT,
    "region" TEXT,
    "subregion" TEXT,

    CONSTRAINT "places_pkey" PRIMARY KEY ("code")
);

-- CreateIndex
CREATE INDEX "places_parent_code_idx" ON "places"("parent_code");

-- AddForeignKey
ALTER TABLE "places" ADD CONSTRAINT "places_parent_code_fkey" FOREIGN KEY ("parent_code") REFERENCES "places"("code") ON DELETE SET NULL ON UPDATE CASCADE;
