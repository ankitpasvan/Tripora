-- V8 — Passenger complaints.
-- image_paths is a JSON array of relative paths under uploads/complaints/.

CREATE TABLE IF NOT EXISTS complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_no VARCHAR(32) NOT NULL UNIQUE,
    user_id UUID,
    user_email VARCHAR(255) NOT NULL,
    category VARCHAR(32) NOT NULL,
    description TEXT NOT NULL,
    related_pnr VARCHAR(20),
    related_order_no VARCHAR(32),
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    escalated BOOLEAN NOT NULL DEFAULT FALSE,
    admin_response TEXT,
    image_paths TEXT NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_complaint_status
        CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED')),
    CONSTRAINT chk_complaint_category
        CHECK (category IN ('CLEANLINESS', 'FOOD', 'STAFF', 'REFUND', 'TECHNICAL', 'OTHER'))
);

CREATE INDEX IF NOT EXISTS idx_complaints_user ON complaints (user_email);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints (status);
