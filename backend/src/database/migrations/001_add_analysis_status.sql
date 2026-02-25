-- Migration: Add analysis status tracking to news table
-- Date: 2026-02-25

-- Add new columns for analysis status tracking
ALTER TABLE news 
ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS analysis_attempts INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_error TEXT,
ADD COLUMN IF NOT EXISTS analyzed_at TIMESTAMP WITH TIME ZONE;

-- Create unique index to prevent duplicate news
CREATE UNIQUE INDEX IF NOT EXISTS unique_news_original_source 
ON news(original_id, source);

-- Create index on status for efficient querying
CREATE INDEX IF NOT EXISTS idx_news_status ON news(status);

-- Update existing news to have 'analyzed' status if they have analysis data
UPDATE news 
SET status = 'analyzed', 
    analyzed_at = updated_at 
WHERE sentiment IS NOT NULL 
  AND topic IS NOT NULL 
  AND status IS NULL;

-- Set remaining news to 'pending'
UPDATE news 
SET status = 'pending' 
WHERE status IS NULL;
