-- An optional description shown on the event details page.
ALTER TABLE events
  ADD COLUMN description TEXT CHECK (description IS NULL OR length(description) <= 2000);
