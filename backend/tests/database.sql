BEGIN;

DO $$
DECLARE
    test_user_id INTEGER;
    test_category_id INTEGER;
    test_listing_id UUID;
    second_listing_id UUID;
    test_email TEXT := 'test-' || txid_current() || '@example.invalid';
BEGIN

    -- Create temporary test records
    INSERT INTO "User" (
        "email", "passwordHash", "firstName", "lastName", "updatedAt"
    )
    VALUES (
        test_email,
        'test-only', 'Test', 'User', CURRENT_TIMESTAMP
    )
    RETURNING "id" INTO test_user_id;

    INSERT INTO "Category" ("name", "slug")
    VALUES (
        'Test Category ' || txid_current(),
        'test-' || txid_current()
    )
    RETURNING "id" INTO test_category_id;

    INSERT INTO "Listing" (
        "id", "sellerId", "categoryId", "title",
        "description", "priceCents", "location",
        "condition", "updatedAt"
    )
    VALUES (
        gen_random_uuid(), test_user_id,
        test_category_id, 'Test Listing',
        'Test description', 0, 'Ljubljana',
        'USED', CURRENT_TIMESTAMP
    )
    RETURNING "id" INTO test_listing_id;

    RAISE NOTICE 'PASS: Valid listing creation';

    -- Test duplicate email
    BEGIN
        INSERT INTO "User" (
            "email", "passwordHash", "firstName", "lastName", "updatedAt"
        )
        VALUES (
            test_email,
            'test-only', 'Duplicate', 'User', CURRENT_TIMESTAMP
        );

        RAISE EXCEPTION 'FAIL: Duplicate email accepted';
    EXCEPTION
        WHEN unique_violation THEN
            RAISE NOTICE 'PASS: Duplicate email rejected';
    END;

    -- Test negative price
    BEGIN
        UPDATE "Listing"
        SET "priceCents" = -1000
        WHERE "id" = test_listing_id;

        RAISE EXCEPTION 'FAIL: Negative price accepted';
    EXCEPTION
        WHEN check_violation THEN
            RAISE NOTICE 'PASS: Negative price rejected';
    END;

    -- Test invalid foreign key
    BEGIN
        UPDATE "Listing"
        SET "sellerId" = (SELECT min("id") - 1 FROM "User")
        WHERE "id" = test_listing_id;

        RAISE EXCEPTION 'FAIL: Invalid foreign key accepted';
    EXCEPTION
        WHEN foreign_key_violation THEN
            RAISE NOTICE 'PASS: Invalid foreign key rejected';
    END;

    -- Test duplicate favorites
    INSERT INTO "Favorite" ("userId", "listingId")
    VALUES (test_user_id, test_listing_id);

    BEGIN
        INSERT INTO "Favorite" ("userId", "listingId")
        VALUES (test_user_id, test_listing_id);

        RAISE EXCEPTION 'FAIL: Duplicate favorite accepted';
    EXCEPTION
        WHEN unique_violation THEN
            RAISE NOTICE 'PASS: Duplicate favorite rejected';
    END;

    -- Test negative image position
    BEGIN
        INSERT INTO "ListingImage" (
            "listingId", "path", "position"
        )
        VALUES (test_listing_id, 'test.jpg', -1);

        RAISE EXCEPTION 'FAIL: Negative image position accepted';
    EXCEPTION
        WHEN check_violation THEN
            RAISE NOTICE 'PASS: Negative image position rejected';
    END;

    -- Create valid image record
    INSERT INTO "ListingImage" (
        "listingId", "path", "position"
    )
    VALUES (test_listing_id, 'test.jpg', 0);

    -- Test duplicate image positions
    BEGIN
        INSERT INTO "ListingImage" (
            "listingId", "path", "position"
        )
        VALUES (test_listing_id, 'another.jpg', 0);

        RAISE EXCEPTION 'FAIL: Duplicate image position accepted';
    EXCEPTION
        WHEN unique_violation THEN
            RAISE NOTICE 'PASS: Duplicate image position rejected';
    END;

    -- Test restricted category deletion
    BEGIN
        DELETE FROM "Category"
        WHERE "id" = test_category_id;

        RAISE EXCEPTION 'FAIL: Category deletion accepted';
    EXCEPTION
        WHEN foreign_key_violation THEN
            RAISE NOTICE 'PASS: Referenced category deletion rejected';
    END;

    -- Test listing cascade deletion
    DELETE FROM "Listing"
    WHERE "id" = test_listing_id;

    IF EXISTS (
        SELECT 1 FROM "Favorite"
        WHERE "listingId" = test_listing_id
    ) OR EXISTS (
        SELECT 1 FROM "ListingImage"
        WHERE "listingId" = test_listing_id
    ) THEN
        RAISE EXCEPTION 'FAIL: Listing cascade deletion';
    END IF;

    RAISE NOTICE 'PASS: Listing cascade deletion';

    -- Create another listing for user cascade testing
    INSERT INTO "Listing" (
        "id", "sellerId", "categoryId", "title",
        "description", "priceCents", "location",
        "condition", "updatedAt"
    )
    VALUES (
        gen_random_uuid(), test_user_id,
        test_category_id, 'Second Test Listing',
        'Test description', 1000, 'Ljubljana',
        'USED', CURRENT_TIMESTAMP
    )
    RETURNING "id" INTO second_listing_id;

    -- Test user cascade deletion
    DELETE FROM "User"
    WHERE "id" = test_user_id;

    IF EXISTS (
        SELECT 1 FROM "Listing"
        WHERE "id" = second_listing_id
    ) THEN
        RAISE EXCEPTION 'FAIL: User cascade deletion';
    END IF;

    RAISE NOTICE 'PASS: User cascade deletion';

    -- Delete a buyer independently of the listing owner.
    INSERT INTO "User" ("email", "passwordHash", "firstName", "lastName", "updatedAt")
    VALUES (test_email, 'test-only', 'New', 'Seller', CURRENT_TIMESTAMP)
    RETURNING "id" INTO test_user_id;

    INSERT INTO "Listing" ("id", "sellerId", "categoryId", "title", "description",
        "priceCents", "location", "condition", "updatedAt")
    VALUES (gen_random_uuid(), test_user_id, test_category_id, 'Test', 'Test', 1,
        'Ljubljana', 'NEW', CURRENT_TIMESTAMP) RETURNING "id" INTO test_listing_id;

    WITH buyer AS (
        INSERT INTO "User" ("email", "passwordHash", "firstName", "lastName", "updatedAt")
        VALUES ('buyer-' || test_email, 'test-only', 'Test', 'Buyer', CURRENT_TIMESTAMP)
        RETURNING "id"
    )
    INSERT INTO "Favorite" ("userId", "listingId") SELECT "id", test_listing_id FROM buyer;

    DELETE FROM "User" WHERE "email" = 'buyer-' || test_email;
    IF EXISTS (SELECT 1 FROM "Favorite" WHERE "listingId" = test_listing_id)
       OR NOT EXISTS (SELECT 1 FROM "Listing" WHERE "id" = test_listing_id) THEN
        RAISE EXCEPTION 'FAIL: Buyer cascade deletion';
    END IF;
    RAISE NOTICE 'PASS: Buyer deletion preserves seller listing';
    RAISE NOTICE 'ALL DATABASE TESTS PASSED';

END $$;

ROLLBACK;
