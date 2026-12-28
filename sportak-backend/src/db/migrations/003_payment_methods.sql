-- Manual-transfer payment methods offered in the apps.
-- The transfer itself happens outside the app; the app records the method,
-- the transfer reference and an optional screenshot, and the captain confirms.
ALTER TABLE subscriptions DROP CONSTRAINT IF EXISTS subscriptions_payment_method_check;
ALTER TABLE subscriptions
  ADD CONSTRAINT subscriptions_payment_method_check
  CHECK (payment_method IN ('vodafone_cash', 'orange_cash', 'etisalat_cash', 'instapay', 'cash', 'other'));

ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_method_check;
ALTER TABLE payments
  ADD CONSTRAINT payments_method_check
  CHECK (method IN ('vodafone_cash', 'orange_cash', 'etisalat_cash', 'instapay', 'cash', 'other'));

-- InstaPay is addressed by a handle (username), not a phone number.
ALTER TABLE users ADD COLUMN IF NOT EXISTS instapay_handle TEXT;

-- Each captain sets their own payment methods and numbers. The client app shows
-- only the chosen captain's own numbers, and only to a trainee who is paying or
-- already subscribed to that captain.
CREATE TABLE IF NOT EXISTS captain_payment_methods (
  captain_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('vodafone_cash', 'orange_cash', 'etisalat_cash', 'instapay')),
  account_number TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (captain_id, method)
);
