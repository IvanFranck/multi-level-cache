-- Colonne d'abord nullable, pour pouvoir remplir les lignes existantes.
ALTER TABLE "Event" ADD COLUMN "slug" TEXT;

-- Slug dérivé du titre ; un suffixe départage les titres identiques.
WITH base AS (
  SELECT "id", trim(BOTH '-' FROM regexp_replace(
    lower(translate("title", 'ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜàâäçéèêëîïôöùûü', 'AAACEEEEIIOOUUUaaaceeeeiioouuu')),
    '[^a-z0-9]+', '-', 'g')) AS s
  FROM "Event"
), ranked AS (
  SELECT "id", s, row_number() OVER (PARTITION BY s ORDER BY "id") AS n FROM base
)
UPDATE "Event" e
SET "slug" = CASE WHEN r.n = 1 THEN r.s ELSE r.s || '-' || e."id" END
FROM ranked r
WHERE r."id" = e."id";

ALTER TABLE "Event" ALTER COLUMN "slug" SET NOT NULL;

CREATE UNIQUE INDEX "Event_slug_key" ON "Event"("slug");
