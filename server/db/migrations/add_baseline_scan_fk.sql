-- Add foreign key constraint for baseline_scan_id in websites table
-- This is done as a migration because scans table needs to exist first

ALTER TABLE websites 
ADD CONSTRAINT fk_websites_baseline_scan_id 
FOREIGN KEY (baseline_scan_id) 
REFERENCES scans(id) 
ON DELETE SET NULL;
