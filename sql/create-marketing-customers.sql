-- Create marketing_customers table for deduplicated SMS campaigns
-- Run this in Supabase SQL Editor

CREATE TABLE marketing_customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    date_of_birth VARCHAR(20) NULL,
    address TEXT NULL,
    service VARCHAR(255) NULL,
    last_visit_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for phone number lookups
CREATE INDEX idx_marketing_phone ON marketing_customers(phone_number);

-- Optional: Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_marketing_customers_updated_at
    BEFORE UPDATE ON marketing_customers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
