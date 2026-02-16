-- Enable PostGIS extension (optional - comment out if not installed)
-- CREATE EXTENSION IF NOT EXISTS postgis;

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar TEXT,
    role VARCHAR(50) DEFAULT 'user',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- News table with geographic support
CREATE TABLE news (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    content TEXT,
    source VARCHAR(50) NOT NULL, -- telegram, twitter, etc.
    channel VARCHAR(255), -- @channel_name
    original_id TEXT, -- original post ID from source (changed to TEXT for long URLs)
    sentiment VARCHAR(20) DEFAULT 'neutral',
    topic VARCHAR(50),
    image_url TEXT,
    source_url TEXT, -- لینک منبع خبر
    location_lat DECIMAL(10, 8),
    location_lng DECIMAL(11, 8),
    location_name VARCHAR(255),
    location_city VARCHAR(255),
    location_country VARCHAR(255),
    published_at TIMESTAMP WITH TIME ZONE,
    crawled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    engagement_score INTEGER DEFAULT 0,
    keywords TEXT[], -- Array of keywords
    metadata JSONB, -- Additional metadata
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_news_published_at ON news (published_at DESC);
CREATE INDEX idx_news_source ON news (source);
CREATE INDEX idx_news_sentiment ON news (sentiment);
CREATE INDEX idx_news_topic ON news (topic);
CREATE INDEX idx_news_location ON news (location_lat, location_lng);
CREATE INDEX idx_news_source_url ON news (source_url);

-- Rules table for monitoring
CREATE TABLE rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    keywords TEXT[] NOT NULL,
    sources VARCHAR(50)[], -- Array of sources to monitor
    topics VARCHAR(50)[], -- Array of topics
    sentiment_filter VARCHAR(20)[], -- Array of sentiments
    location_filter_bounds JSONB, -- Geographic boundary as JSON
    is_active BOOLEAN DEFAULT true,
    alert_threshold INTEGER DEFAULT 1, -- Minimum matches to trigger alert
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Alerts table
CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    severity VARCHAR(20) NOT NULL, -- critical, high, medium, low
    alert_type VARCHAR(50) NOT NULL, -- political, security, etc.
    rule_id UUID REFERENCES rules(id),
    related_news_ids UUID[], -- Array of related news IDs
    location_lat DECIMAL(10, 8),
    location_lng DECIMAL(11, 8),
    location_name VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    acknowledged_by UUID REFERENCES users(id),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_alerts_severity ON alerts (severity);
CREATE INDEX idx_alerts_type ON alerts (alert_type);
CREATE INDEX idx_alerts_created_at ON alerts (created_at DESC);

-- Chat sessions
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    mode VARCHAR(20) NOT NULL, -- internal, web_search, news_link
    title VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Chat messages
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES chat_sessions(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL, -- user, assistant
    content TEXT NOT NULL,
    mode VARCHAR(20) NOT NULL,
    sources TEXT[], -- Array of source URLs
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_session ON chat_messages (session_id, created_at);

-- News verifications
CREATE TABLE news_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    news_url TEXT NOT NULL,
    news_title TEXT,
    status VARCHAR(20) DEFAULT 'pending', -- pending, analyzing, completed, failed
    progress INTEGER DEFAULT 0, -- 0-100
    final_score INTEGER, -- 0-100
    verdict VARCHAR(20), -- true, false, partially_true, unverifiable
    summary TEXT,
    sources TEXT[],
    steps JSONB, -- Array of verification steps
    requested_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE
);

-- Crawl sources
CREATE TABLE crawl_sources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- telegram, rss, twitter
    url TEXT,
    channel_id VARCHAR(255), -- For Telegram channels
    is_active BOOLEAN DEFAULT true,
    last_crawled_at TIMESTAMP WITH TIME ZONE,
    crawl_interval_minutes INTEGER DEFAULT 5,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User preferences
CREATE TABLE user_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    alert_types VARCHAR(50)[],
    topics VARCHAR(50)[],
    regions TEXT[],
    notification_settings JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User custom topics
CREATE TABLE user_topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    label VARCHAR(255) NOT NULL,
    color VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, name)
);

CREATE INDEX idx_user_topics_user ON user_topics (user_id);

-- User news edits/tags
CREATE TABLE user_news_edits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    news_id UUID REFERENCES news(id),
    sentiment VARCHAR(20),
    alert_category VARCHAR(50),
    topic VARCHAR(50),
    tags TEXT[],
    keywords TEXT[],
    location_city VARCHAR(255),
    location_country VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, news_id)
);

-- User bookmarked news
CREATE TABLE user_bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    news_id UUID REFERENCES news(id) ON DELETE CASCADE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, news_id)
);

CREATE INDEX idx_user_bookmarks_user ON user_bookmarks (user_id, created_at DESC);
CREATE INDEX idx_user_news_edits_user ON user_news_edits (user_id, news_id);

-- Create functions for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_news_updated_at BEFORE UPDATE ON news FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rules_updated_at BEFORE UPDATE ON rules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_alerts_updated_at BEFORE UPDATE ON alerts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_chat_sessions_updated_at BEFORE UPDATE ON chat_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_crawl_sources_updated_at BEFORE UPDATE ON crawl_sources FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE ON user_preferences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_news_edits_updated_at BEFORE UPDATE ON user_news_edits FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();