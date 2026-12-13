-- AlterTable
ALTER TABLE "lessons" ADD COLUMN     "article" JSONB NOT NULL DEFAULT '{"version":1,"blocks":[]}';
