-- Contact details on the profile. All optional, but a saved first name can't be blank.
-- The existing name column stays as the display name and is rebuilt from these parts when they change.
ALTER TABLE users
  ADD COLUMN prefix TEXT CHECK (prefix IS NULL OR length(prefix) <= 20),
  ADD COLUMN first_name TEXT CHECK (first_name IS NULL OR length(first_name) BETWEEN 1 AND 60),
  ADD COLUMN last_name TEXT CHECK (last_name IS NULL OR length(last_name) <= 60),
  ADD COLUMN suffix TEXT CHECK (suffix IS NULL OR length(suffix) <= 20),
  ADD COLUMN social_handle TEXT CHECK (social_handle IS NULL OR (length(social_handle) <= 100 AND social_handle !~ '\s')),
  ADD COLUMN address TEXT CHECK (address IS NULL OR length(address) <= 300);

-- Existing users: the first word of their name becomes the first name, the rest the last name.
UPDATE users
SET first_name = left(split_part(trim(name), ' ', 1), 60),
    last_name = nullif(left(trim(substr(trim(name), length(split_part(trim(name), ' ', 1)) + 1)), 60), '');
