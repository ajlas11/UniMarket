BEGIN;

DO $$
DECLARE
    test_user_id INTEGER;
    test_category_id INTEGER;
    test_listing_id INTEGER;
    test_email TEXT := 'test-' || txid_current() || '@example.invalid';
BEGIN

    -- Create temporary test records
    INSERT INTO "User" ("email", "passwordHash", "name")
    VALUES (test_email, 'test-only', 'Test User')
    RETURNING "id" INTO test_user_id;

    INSERT INTO "Category" ("name", "slug")
    VALUES (
        'Test Category ' || txid_current(),
        'test-' || txid_current()
    )
    RETURNING "id" INTO test_category_id;

    INSERT INTO "Listing" (
        "sellerId", "categoryId", "title",
        "description", "price", "location",
        "condition", "updatedAt"
    )
    VALUES (
        test_user_id, test_category_id, 'Test Listing',
        'Test description', 0, 'Ljubljana',
        'used', CURRENT_TIMESTAMP
    )
    RETURNING "id" INTO test_listing_id;

    RAISE NOTICE 'PASS: Valid listing creation';

    -- Test duplicate email
    BEGIN
        INSERT INTO "User" ("email", "passwordHash", "name")
        VALUES (test_email, 'test-only', 'Duplicate User');

        RAISE EXCEPTION 'FAIL: Duplicate email accepted';
    EXCEPTION
        WHEN unique_violation THEN
            RAISE NOTICE 'PASS: Duplicate email rejected';
    END;

    -- Test negative price
    BEGIN
        UPDATE "Listing"
        SET "price" = -10
        WHERE "id" = test_listing_id;

        RAISE EXCEPTION 'FAIL: Negative price accepted';
    EXCEPTION
        WHEN check_violation THEN
            RAISE NOTICE 'PASS: Negative price rejected';
    END;

    -- Test invalid foreign key
    BEGIN
        UPDATE "Listing"
        SET "sellerId" = -1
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

    -- Test image display order
    BEGIN
        INSERT INTO "ListingImage" (
            "listingId", "path", "displayOrder"
        )
        VALUES (test_listing_id, 'test.jpg', -1);

        RAISE EXCEPTION 'FAIL: Negative image order accepted';
    EXCEPTION
        WHEN check_violation THEN
            RAISE NOTICE 'PASS: Negative image order rejected';
    END;

    -- Create valid image record
    INSERT INTO "ListingImage" (
        "listingId", "path", "displayOrder"
    )
    VALUES (test_listing_id, 'test.jpg', 0);

    -- Test cascade deletion
    DELETE FROM "Listing"
    WHERE "id" = test_listing_id;

    IF EXISTS (
        SELECT 1 FROM "Favorite"
        WHERE "listingId" = test_listing_id
    ) OR EXISTS (
        SELECT 1 FROM "ListingImage"
        WHERE "listingId" = test_listing_id
    ) THEN
        RAISE EXCEPTION 'FAIL: Cascade deletion';
    END IF;

    RAISE NOTICE 'PASS: Cascade deletion';
    RAISE NOTICE 'ALL DATABASE TESTS PASSED';

END $$;

ROLLBACK;