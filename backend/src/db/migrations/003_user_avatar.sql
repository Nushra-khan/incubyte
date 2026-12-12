-- An optional profile photo, stored as a small image data URL (the browser shrinks it before upload).
-- Only PNG, JPEG or WebP data, and at most about 50 KB, so nothing else can be stored or rendered.
ALTER TABLE users
  ADD COLUMN avatar TEXT CHECK (
    avatar IS NULL OR (avatar ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$' AND length(avatar) <= 70000)
  );
