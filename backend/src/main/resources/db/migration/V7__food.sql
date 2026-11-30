-- V7 — Railway food ordering (DEMO).
-- No real food is ordered or delivered. Restaurants/menus are seeded demo
-- data; the FSSAI licence strings are demo text, not verified licences.
-- Real food ordering needs an IRCTC-authorised e-catering partner.

CREATE TABLE IF NOT EXISTS restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    station_code VARCHAR(10) NOT NULL,
    name VARCHAR(120) NOT NULL,
    cuisine VARCHAR(80) NOT NULL,
    veg_only BOOLEAN NOT NULL DEFAULT FALSE,
    rating NUMERIC(3, 2) NOT NULL DEFAULT 0,
    fssai_licence VARCHAR(40) NOT NULL,
    delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0,
    min_order NUMERIC(10, 2) NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_restaurants_station ON restaurants (station_code);

CREATE TABLE IF NOT EXISTS menu_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants (id),
    name VARCHAR(120) NOT NULL,
    description VARCHAR(500),
    price NUMERIC(10, 2) NOT NULL,
    veg BOOLEAN NOT NULL DEFAULT TRUE,
    category VARCHAR(40) NOT NULL,
    available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON menu_items (restaurant_id);

CREATE TABLE IF NOT EXISTS food_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_no VARCHAR(32) NOT NULL UNIQUE,
    user_id UUID,
    user_email VARCHAR(255) NOT NULL,
    train_pnr VARCHAR(10) NOT NULL,
    delivery_station VARCHAR(10) NOT NULL,
    restaurant_id UUID NOT NULL REFERENCES restaurants (id),
    items_json TEXT NOT NULL,
    total_amount NUMERIC(10, 2) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PLACED',
    payment_ref VARCHAR(100),
    idempotency_key VARCHAR(100) UNIQUE,
    rating SMALLINT,
    rating_comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_food_order_status
        CHECK (status IN ('PLACED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED')),
    CONSTRAINT chk_food_order_rating
        CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5))
);

CREATE INDEX IF NOT EXISTS idx_food_orders_user ON food_orders (user_email);
CREATE INDEX IF NOT EXISTS idx_food_orders_pnr ON food_orders (train_pnr);

-- ---------------------------------------------------------------------------
-- Seed restaurants (fixed UUIDs so menu items can reference them).
-- 7 restaurants across 6 stations: NDLS x2, BPL, JHS, ETW, CNB, MAS.
-- ---------------------------------------------------------------------------
INSERT INTO restaurants
    (id, station_code, name, cuisine, veg_only, rating, fssai_licence, delivery_fee, min_order)
VALUES
    ('11111111-1111-1111-1111-111111111001', 'NDLS', 'Annapurna Express Kitchen', 'North Indian', FALSE, 4.6, 'DEMO-FSSAI-10012043001234', 25.00, 99.00),
    ('11111111-1111-1111-1111-111111111002', 'NDLS', 'Sattvik Bhojanalaya', 'Pure Veg', TRUE, 4.4, 'DEMO-FSSAI-10012043001235', 20.00, 79.00),
    ('11111111-1111-1111-1111-111111111003', 'BPL', 'Bhojpur Zaika', 'North Indian', FALSE, 4.3, 'DEMO-FSSAI-10012043001236', 25.00, 99.00),
    ('11111111-1111-1111-1111-111111111004', 'JHS', 'Bundeli Swad', 'North Indian', FALSE, 4.2, 'DEMO-FSSAI-10012043001237', 20.00, 89.00),
    ('11111111-1111-1111-1111-111111111005', 'ETW', 'Etawah Tandoor House', 'Mughlai', FALSE, 4.1, 'DEMO-FSSAI-10012043001238', 20.00, 89.00),
    ('11111111-1111-1111-1111-111111111006', 'CNB', 'Awadhi Dastarkhwan', 'Awadhi', FALSE, 4.7, 'DEMO-FSSAI-10012043001239', 30.00, 149.00),
    ('11111111-1111-1111-1111-111111111007', 'MAS', 'Chennai Tiffin Centre', 'South Indian', FALSE, 4.5, 'DEMO-FSSAI-10012043001240', 20.00, 79.00)
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Seed menus: 5 items per restaurant = 35 items.
-- ---------------------------------------------------------------------------
INSERT INTO menu_items (restaurant_id, name, description, price, veg, category) VALUES
-- Annapurna Express Kitchen (NDLS)
('11111111-1111-1111-1111-111111111001', 'Paneer Butter Masala', 'Cottage cheese in rich tomato-butter gravy', 189.00, TRUE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111001', 'Butter Chicken', 'Tandoori chicken folded into creamy tomato gravy', 249.00, FALSE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111001', 'Butter Naan (2 pc)', 'Soft tandoor-baked naan brushed with butter', 59.00, TRUE, 'BREADS'),
('11111111-1111-1111-1111-111111111001', 'Veg Biryani', 'Fragrant basmati layered with vegetables and saffron', 169.00, TRUE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111001', 'Masala Chaas', 'Spiced buttermilk with roasted cumin', 39.00, TRUE, 'BEVERAGES'),
-- Sattvik Bhojanalaya (NDLS, pure veg)
('11111111-1111-1111-1111-111111111002', 'Sattvik Thali', 'Dal, sabzi, rice, 3 rotis, salad and curd — no onion, no garlic', 149.00, TRUE, 'THALI'),
('11111111-1111-1111-1111-111111111002', 'Jain Paneer Tikka', 'Grilled paneer tikka, Jain preparation', 179.00, TRUE, 'STARTER'),
('11111111-1111-1111-1111-111111111002', 'Dal Khichdi', 'Comforting moong dal khichdi with ghee', 119.00, TRUE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111002', 'Aloo Paratha (2 pc)', 'Stuffed potato parathas with white butter and curd', 99.00, TRUE, 'BREADS'),
('11111111-1111-1111-1111-111111111002', 'Gulab Jamun (2 pc)', 'Warm syrup-soaked gulab jamun', 49.00, TRUE, 'DESSERT'),
-- Bhojpur Zaika (BPL)
('11111111-1111-1111-1111-111111111003', 'Litti Chokha', 'Roasted whole-wheat littis with smoky baingan chokha', 129.00, TRUE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111003', 'Chicken Curry', 'Home-style chicken curry with onions and spices', 229.00, FALSE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111003', 'Poha Jalebi', 'Indori-style poha served with crisp jalebi', 89.00, TRUE, 'SNACKS'),
('11111111-1111-1111-1111-111111111003', 'Veg Poha', 'Flattened rice with peanuts, curry leaves and lemon', 69.00, TRUE, 'SNACKS'),
('11111111-1111-1111-1111-111111111003', 'Sweet Lassi', 'Thick sweetened curd lassi', 59.00, TRUE, 'BEVERAGES'),
-- Bundeli Swad (JHS)
('11111111-1111-1111-1111-111111111004', 'Bedai with Aloo Sabzi', 'Crisp stuffed bedai with spicy potato sabzi', 99.00, TRUE, 'SNACKS'),
('11111111-1111-1111-1111-111111111004', 'Paneer Do Pyaza', 'Paneer cooked with double onions and capsicum', 179.00, TRUE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111004', 'Egg Curry', 'Boiled eggs in onion-tomato masala', 159.00, FALSE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111004', 'Jeera Rice', 'Basmati rice tempered with cumin and ghee', 109.00, TRUE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111004', 'Rasgulla (2 pc)', 'Soft chenna rasgulla in light syrup', 45.00, TRUE, 'DESSERT'),
-- Etawah Tandoor House (ETW)
('11111111-1111-1111-1111-111111111005', 'Tandoori Chicken (Half)', 'Char-grilled chicken marinated overnight', 259.00, FALSE, 'STARTER'),
('11111111-1111-1111-1111-111111111005', 'Chicken Biryani', 'Dum-cooked biryani with raita and salan', 219.00, FALSE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111005', 'Dal Makhani', 'Slow-cooked black urad with butter and cream', 159.00, TRUE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111005', 'Tandoori Roti (2 pc)', 'Whole-wheat roti from the clay tandoor', 39.00, TRUE, 'BREADS'),
('11111111-1111-1111-1111-111111111005', 'Hakka Noodles', 'Indo-Chinese noodles with vegetables', 139.00, TRUE, 'CHINESE'),
-- Awadhi Dastarkhwan (CNB)
('11111111-1111-1111-1111-111111111006', 'Galouti Kebab (4 pc)', 'Melt-in-mouth Lucknowi galouti with sheermal', 279.00, FALSE, 'STARTER'),
('11111111-1111-1111-1111-111111111006', 'Awadhi Mutton Biryani', 'Slow-dum biryani, Lucknow style', 299.00, FALSE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111006', 'Paneer Korma', 'Paneer in a mild cashew-melon-seed gravy', 199.00, TRUE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111006', 'Sheermal', 'Saffron-flavoured Awadhi flatbread', 49.00, TRUE, 'BREADS'),
('11111111-1111-1111-1111-111111111006', 'Kulfi Falooda', 'Malai kulfi with falooda and rose syrup', 89.00, TRUE, 'DESSERT'),
-- Chennai Tiffin Centre (MAS)
('11111111-1111-1111-1111-111111111007', 'Masala Dosa', 'Crisp dosa with spiced potato filling and chutneys', 99.00, TRUE, 'SOUTH_INDIAN'),
('11111111-1111-1111-1111-111111111007', 'Idli Sambar (3 pc)', 'Steamed idlis with hot sambar and chutney', 79.00, TRUE, 'SOUTH_INDIAN'),
('11111111-1111-1111-1111-111111111007', 'Chettinad Chicken Curry', 'Fiery Chettinad chicken with steamed rice', 239.00, FALSE, 'MAIN_COURSE'),
('11111111-1111-1111-1111-111111111007', 'Filter Coffee', 'South Indian filter coffee, frothy and strong', 35.00, TRUE, 'BEVERAGES'),
('11111111-1111-1111-1111-111111111007', 'Curd Rice', 'Cooling curd rice with pomegranate and pickle', 89.00, TRUE, 'SOUTH_INDIAN');
