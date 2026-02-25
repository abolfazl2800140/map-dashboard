-- Add cached_image_url column to news table
ALTER TABLE news ADD COLUMN IF NOT EXISTS cached_image_url TEXT;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_news_cached_image ON news(cached_image_url) WHERE cached_image_url IS NULL;

-- Add comment
COMMENT ON COLUMN news.cached_image_url IS 'Local cached path for the news image';
