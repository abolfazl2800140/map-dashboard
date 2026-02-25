-- Migration: Add worker health monitoring table
-- Date: 2026-02-25

-- Worker health tracking table
CREATE TABLE IF NOT EXISTS worker_health (
    worker_id VARCHAR(100) PRIMARY KEY,
    last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    status VARCHAR(20) DEFAULT 'idle', -- idle, busy, alive, dead
    current_job_id VARCHAR(255),
    jobs_processed INTEGER DEFAULT 0,
    jobs_failed INTEGER DEFAULT 0,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for health checks
CREATE INDEX IF NOT EXISTS idx_worker_health_last_seen ON worker_health(last_seen_at);
CREATE INDEX IF NOT EXISTS idx_worker_health_status ON worker_health(status);

-- Function to check for dead workers
CREATE OR REPLACE FUNCTION check_dead_workers()
RETURNS TABLE(worker_id VARCHAR, last_seen_at TIMESTAMP WITH TIME ZONE) AS $$
BEGIN
    RETURN QUERY
    SELECT wh.worker_id, wh.last_seen_at
    FROM worker_health wh
    WHERE wh.last_seen_at < NOW() - INTERVAL '120 seconds'
    AND wh.status != 'dead';
END;
$$ LANGUAGE plpgsql;

-- Add trigger for updated_at
CREATE TRIGGER update_worker_health_updated_at 
BEFORE UPDATE ON worker_health 
FOR EACH ROW 
EXECUTE FUNCTION update_updated_at_column();
