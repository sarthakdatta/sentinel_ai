-- Add page_url column to findings table to track which page each finding is on
ALTER TABLE findings 
ADD COLUMN IF NOT EXISTS page_url VARCHAR(500);

-- Add index for faster queries by page
CREATE INDEX IF NOT EXISTS idx_findings_page_url ON findings(page_url);

-- Update existing findings to extract page_url from evidence if available
-- (This will be null for existing findings, but that's okay)






