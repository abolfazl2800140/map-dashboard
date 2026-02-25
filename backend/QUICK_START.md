# Quick Start Guide

## Prerequisites

1. **PostgreSQL** running on localhost:5432
2. **Redis** installed and running
3. **Node.js** 18+ installed

## Step-by-Step Setup

### 1. Install Redis

**Windows (using Chocolatey):**

```bash
choco install redis-64
redis-server
```

**Linux:**

```bash
sudo apt-get install redis-server
sudo systemctl start redis
```

**Mac:**

```bash
brew install redis
brew services start redis
```

**Verify Redis:**

```bash
redis-cli ping
# Should return: PONG
```

### 2. Run Database Migration

```bash
npm run db:migrate
```

Expected output:

```
Running migration: 001_add_analysis_status.sql
Migration completed successfully
```

### 3. Start the System

**Option A: Development Mode (2 terminals)**

Terminal 1 - API Server:

```bash
npm run dev
```

Terminal 2 - Worker:

```bash
npm run worker:dev
```

**Option B: Production Mode**

Build first:

```bash
npm run build
```

Terminal 1:

```bash
npm start
```

Terminal 2:

```bash
node dist/worker.js
```

### 4. Verify Everything Works

**Check Health:**

```bash
curl http://localhost:3001/api/health
```

Expected response:

```json
{
  "status": "healthy",
  "checks": {
    "database": true,
    "redis": true,
    "analysisAPI": true,
    "queue": { "waiting": 0, "active": 0, "failed": 0 },
    "circuitBreaker": { "opened": false, "closed": true }
  }
}
```

**Trigger a Crawl:**

```bash
curl -X POST http://localhost:3001/api/crawl/trigger
```

**Watch Logs:**

```bash
tail -f logs/app.log
```

You should see:

1. RSS crawl starting
2. News saved with status=pending
3. Job added to queue
4. Worker processing job
5. Analysis completed
6. News status updated to analyzed

## Troubleshooting

### Redis Not Running

```bash
# Check if Redis is running
redis-cli ping

# If not, start it
redis-server
```

### Migration Failed

```bash
# Check database connection
psql -U postgres -d news_intelligence -c "SELECT 1"

# If connection fails, check .env file
cat .env | grep DB_
```

### Worker Not Processing

```bash
# Check worker logs
tail -f logs/app.log | grep "worker"

# Check queue
redis-cli
LLEN bull:analysisQueue:wait
```

### Analysis API Timeout

```bash
# Check if API is reachable
curl -I http://78.39.182.49:8000/analyze

# Check circuit breaker status
curl http://localhost:3001/api/health | jq '.checks.circuitBreaker'
```

## What Changed?

### Old Flow

```
Crawl → Block while analyzing → Save analyzed news
```

Problem: If analysis fails, news is lost

### New Flow

```
Crawl → Save raw news (pending) → Continue
                                      ↓
Worker picks up → Analyze → Update status
```

Benefits:

- News never lost
- Non-blocking crawls
- Automatic retries
- Survives crashes

## Monitoring Commands

### Check News Status

```sql
psql -U postgres -d news_intelligence

SELECT status, COUNT(*) FROM news GROUP BY status;
```

### Check Queue

```bash
redis-cli
LLEN bull:analysisQueue:wait    # Waiting jobs
LLEN bull:analysisQueue:active  # Processing jobs
ZCARD bull:analysisQueue:failed # Failed jobs
```

### View Failed News

```sql
SELECT id, title, last_error, analysis_attempts
FROM news
WHERE status = 'failed'
ORDER BY updated_at DESC
LIMIT 5;
```

## Success Indicators

✅ Health endpoint returns 200
✅ Both server and worker running
✅ Redis responding to PING
✅ News being saved with status=pending
✅ Worker processing jobs
✅ News status changing to analyzed

## Need Help?

1. Check `REFACTOR_GUIDE.md` for detailed documentation
2. Check logs in `logs/app.log` and `logs/error.log`
3. Verify all services running: PostgreSQL, Redis, API Server, Worker
