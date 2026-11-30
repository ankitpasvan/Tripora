-- V9: payments, refunds and notifications (Worker 5)
-- DEMO RULE: all payments are Razorpay TEST mode or mock; no real money moves.

CREATE TABLE IF NOT EXISTS payments (
    id BIGSERIAL PRIMARY KEY,
    booking_ref VARCHAR(64) NOT NULL,
    booking_type VARCHAR(16) NOT NULL CHECK (booking_type IN ('TRAIN', 'FLIGHT', 'FOOD')),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    currency VARCHAR(8) NOT NULL DEFAULT 'INR',
    method VARCHAR(16) NOT NULL CHECK (method IN ('UPI', 'CARD', 'NETBANKING')),
    status VARCHAR(16) NOT NULL DEFAULT 'INITIATED'
        CHECK (status IN ('INITIATED', 'SUCCESS', 'FAILED')),
    idempotency_key VARCHAR(128) NOT NULL,
    provider_ref VARCHAR(128),
    provider_order_id VARCHAR(128),
    provider VARCHAR(32) NOT NULL DEFAULT 'MOCK',
    webhook_verified BOOLEAN NOT NULL DEFAULT FALSE,
    user_email VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_payments_idempotency_key UNIQUE (idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_payments_booking_ref ON payments (booking_ref);
CREATE INDEX IF NOT EXISTS idx_payments_user_email ON payments (user_email);
CREATE INDEX IF NOT EXISTS idx_payments_provider_order_id ON payments (provider_order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments (status);

CREATE TABLE IF NOT EXISTS refunds (
    id BIGSERIAL PRIMARY KEY,
    payment_id BIGINT NOT NULL,
    booking_ref VARCHAR(64) NOT NULL,
    user_email VARCHAR(255) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    currency VARCHAR(8) NOT NULL DEFAULT 'INR',
    status VARCHAR(16) NOT NULL DEFAULT 'REQUESTED'
        CHECK (status IN ('REQUESTED', 'PROCESSING', 'COMPLETED', 'REJECTED')),
    reason VARCHAR(500),
    admin_note VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_refunds_payment_id ON refunds (payment_id);
CREATE INDEX IF NOT EXISTS idx_refunds_user_email ON refunds (user_email);
CREATE INDEX IF NOT EXISTS idx_refunds_status ON refunds (status);

CREATE TABLE IF NOT EXISTS refund_events (
    id BIGSERIAL PRIMARY KEY,
    refund_id BIGINT NOT NULL REFERENCES refunds (id) ON DELETE CASCADE,
    status VARCHAR(16) NOT NULL CHECK (status IN ('REQUESTED', 'PROCESSING', 'COMPLETED', 'REJECTED')),
    note VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_refund_events_refund_id ON refund_events (refund_id);

CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    user_email VARCHAR(255) NOT NULL,
    type VARCHAR(32) NOT NULL CHECK (type IN (
        'BOOKING_CONFIRMED', 'PAYMENT_SUCCESS', 'PAYMENT_FAILED', 'DELAY_ALERT',
        'REFUND_UPDATE', 'COMPLAINT_RESPONSE', 'GENERAL')),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    ref_type VARCHAR(32),
    ref_id VARCHAR(64),
    read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_email ON notifications (user_email);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications (user_email, read);
