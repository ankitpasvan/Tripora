-- V11: fix food_orders.rating column type to match the JPA entity.
-- V7 created it as SMALLINT, but FoodOrder.rating is a Java Integer, so
-- Hibernate schema validation (ddl-auto=validate) fails on PostgreSQL with:
--   found [int2 (Types#SMALLINT)], but expecting [integer (Types#INTEGER)]
-- The CHECK constraint (1..5) is unaffected by the type change.
ALTER TABLE food_orders ALTER COLUMN rating TYPE INTEGER;
