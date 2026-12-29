ALTER TABLE tracking_events ADD COLUMN is_entry INTEGER CHECK (is_entry IN (0, 1));
ALTER TABLE tracking_events ADD COLUMN referrer_domain TEXT;
ALTER TABLE tracking_events ADD COLUMN utm_source TEXT;
ALTER TABLE tracking_events ADD COLUMN utm_medium TEXT;
ALTER TABLE tracking_events ADD COLUMN utm_campaign TEXT;
ALTER TABLE tracking_events ADD COLUMN utm_term TEXT;
ALTER TABLE tracking_events ADD COLUMN utm_content TEXT;
