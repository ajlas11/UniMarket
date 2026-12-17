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

-- Demo users
INSERT INTO "User" ("email", "passwordHash", "name")
VALUES
    (
        'seller@example.com',
        '$2b$10$IdJyPu3khvcOzkBRnqifS.DpSmHeor5sMipGzt2Jrzj4zNcdQJEdO',
        'Demo Seller'
    ),
    (
        'buyer@example.com',
        '$2b$10$SmGEBNlq28SrY0YoE5gCdu1c52WKS3jS2um34cweqFSdZ7lLgw.Q.',
        'Demo Buyer'
    )
ON CONFLICT ("email") DO NOTHING;

-- Demo listings
INSERT INTO "Listing" (
    "sellerId",
    "categoryId",
    "title",
    "description",
    "price",
    "location",
    "condition",
    "updatedAt"
)
SELECT
    u."id",
    c."id",
    s.title,
    s.description,
    s.price,
    'Ljubljana',
    'used'::"ItemCondition",
    CURRENT_TIMESTAMP
FROM (
    VALUES
        ('Učbenik za matematiko', 'Dobro ohranjen učbenik.', 15.00, 'books'),
        ('Brezžične slušalke', 'Rabljene slušalke.', 35.00, 'electronics'),
        ('Namizna svetilka', 'Primerna za študentsko sobo.', 10.00, 'living'),
        ('Košarkarska žoga', 'Dobro ohranjena žoga.', 12.50, 'sport')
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