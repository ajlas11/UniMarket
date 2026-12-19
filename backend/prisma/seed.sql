BEGIN;

-- Categories
INSERT INTO "Category" ("name", "slug")
VALUES
    ('Učbeniki in študijsko gradivo', 'books'),
    ('Elektronika', 'electronics'),
    ('Dom in bivanje', 'living'),
    ('Oblačila', 'clothes'),
    ('Šport', 'sport'),
    ('Študijski pripomočki', 'supplies'),
    ('Prosti čas', 'leisure'),
    ('Ostalo', 'other')
ON CONFLICT ("slug") DO NOTHING;

-- Never attach fixtures to an unrelated account.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM "User"
        WHERE "email" IN ('seller@example.com', 'buyer@example.com')
        AND ("firstName" <> 'Demo' OR "lastName" <> CASE "email"
            WHEN 'seller@example.com' THEN 'Seller' ELSE 'Buyer' END)
    ) THEN
        RAISE EXCEPTION 'A demo address is already in use';
    END IF;
END $$;

-- Demo users
INSERT INTO "User" (
    "email",
    "passwordHash",
    "firstName",
    "lastName",
    "emailVerifiedAt",
    "updatedAt"
)
VALUES
    (
        'seller@example.com',
        '$2b$10$IdJyPu3khvcOzkBRnqifS.DpSmHeor5sMipGzt2Jrzj4zNcdQJEdO',
        'Demo', 'Seller',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'buyer@example.com',
        '$2b$10$SmGEBNlq28SrY0YoE5gCdu1c52WKS3jS2um34cweqFSdZ7lLgw.Q.',
        'Demo', 'Buyer',
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
ON CONFLICT ("email") DO NOTHING;

-- Demo listings
INSERT INTO "Listing" (
    "id",
    "sellerId",
    "categoryId",
    "title",
    "description",
    "priceCents",
    "location",
    "condition",
    "updatedAt"
)
SELECT
    gen_random_uuid(),
    u."id",
    c."id",
    s.title,
    s.description,
    s.price,
    'Ljubljana',
    'USED'::"ListingCondition",
    CURRENT_TIMESTAMP
FROM (
    VALUES
        ('Učbenik za matematiko', 'Dobro ohranjen učbenik.', 1500, 'books'),
        ('Brezžične slušalke', 'Rabljene slušalke.', 3500, 'electronics'),
        ('Namizna svetilka', 'Primerna za študentsko sobo.', 1000, 'living'),
        ('Košarkarska žoga', 'Dobro ohranjena žoga.', 1250, 'sport')
) AS s(title, description, price, category)
JOIN "Category" c ON c."slug" = s.category
JOIN "User" u ON u."email" = 'seller@example.com'
WHERE NOT EXISTS (
    SELECT 1
    FROM "Listing" l
    WHERE l."title" = s.title
      AND l."sellerId" = u."id"
);

-- Demo favorite
INSERT INTO "Favorite" ("userId", "listingId")
SELECT u."id", l."id"
FROM "User" u
JOIN "Listing" l ON l."title" = 'Učbenik za matematiko'
JOIN "User" seller ON seller."id" = l."sellerId"
WHERE u."email" = 'buyer@example.com'
  AND seller."email" = 'seller@example.com'
ON CONFLICT DO NOTHING;

COMMIT;
