-- When the person accepted the Terms and Privacy Policy at sign-up (null for accounts made by the seed script).
-- When the account was deleted. A deleted account keeps its id so past bookings stay stored,
-- but every personal detail is wiped and it can no longer log in.
ALTER TABLE users
  ADD COLUMN terms_accepted_at TIMESTAMPTZ,
  ADD COLUMN deleted_at TIMESTAMPTZ;
