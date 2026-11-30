-- V2 — Saved travellers + demo seed accounts (SPEC.md).
-- DEMO ONLY: these are the SPEC demo accounts — change or remove them
-- before any production use. Hashes below are BCrypt (cost 10) of
-- "Admin@1234" and "Demo@1234" respectively (verified at seed time).

CREATE TABLE IF NOT EXISTS passengers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    full_name VARCHAR(100) NOT NULL,
    age INT NOT NULL,
    gender VARCHAR(10) NOT NULL,
    berth_preference VARCHAR(20) NOT NULL DEFAULT 'NO_PREFERENCE',
    id_proof_type VARCHAR(30),
    id_proof_number VARCHAR(50),
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_passengers_user_id ON passengers (user_id);

INSERT INTO users (name, email, password_hash, role, email_verified)
VALUES (
    'Tripora Admin',
    'admin@tripora.in',
    '$2a$10$qlMI0mEwqmYfS8FgQf8g3OCn8HLMGFa0u/xacImOWYyVBUKGBvrsy',
    'ADMIN',
    TRUE
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO users (name, email, password_hash, role, email_verified)
VALUES (
    'Demo Traveller',
    'demo@tripora.in',
    '$2a$10$kjCxAHZrEvmXvASGeWm3ZOJgLlHCdiKT8YbfwZjO44D9FQ0KuFIiu',
    'USER',
    TRUE
)
ON CONFLICT (email) DO NOTHING;
