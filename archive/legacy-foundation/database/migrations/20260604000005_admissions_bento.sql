-- Drop old flat columns
ALTER TABLE programs 
  DROP COLUMN IF EXISTS min_gpa_us,
  DROP COLUMN IF EXISTS min_ib_score,
  DROP COLUMN IF EXISTS requires_sat,
  DROP COLUMN IF EXISTS tuition_per_year;

-- Add new flexible JSONB and specific tuition columns
ALTER TABLE programs 
  ADD COLUMN tuition_domestic integer,
  ADD COLUMN tuition_international integer,
  ADD COLUMN admission_requirements jsonb DEFAULT '{}'::jsonb;

-- Create GIN index for performance on JSONB queries
CREATE INDEX IF NOT EXISTS idx_programs_admission_reqs ON programs USING GIN (admission_requirements);
