-- An optional link to the organiser's own page, for details or payment on their site.
-- Only https links are allowed, so a ticket can never point at an unsafe page.
ALTER TABLE events
  ADD COLUMN organiser_url TEXT CHECK (organiser_url IS NULL OR organiser_url LIKE 'https://%');
