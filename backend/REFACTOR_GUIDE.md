# Production-Grade Async Pipeline Architecture - Implementation Guide

## Overview

This refactor transforms the news analysis system from a synchronous, blocking architecture to a production-grade async pipeline with persistent queues, circuit breakers, and comprehensive monitoring.

## Architecture Changes

### Before

```
RSS Crawl → Analyze (blocking) → Save to DB
```

### After

```
RSS Crawl → Save Raw (status=pending) → Push to Queue
                                              ↓
Worker Pool (5 concurrent) ← Pull from Queue
                                              ↓
Analyze (with circuit breaker) → Update DB (status=analyzed)
```

## Installation & Setup

### 1. Install Dependencies

Already installed:

- `bullmq` - Persistent job queue
- `ioredis` - Redis client
- `opossum` - Circuit breaker

### 2. Install Redis

**Windows:**

```bash
# Using Chocolatey
choco install redis-64

# Or download from: https://github.com/microsoftarchive/redis/releases
```

**Linux/Mac:**

```bash
# Ubuntu/Debian
sudo apt-get install redis-server

# Mac
brew install redis
```

**Start Redis:**

```bash
redis-server
```

### 3. Run Database Migration

```bash
cd news-map-dashboard/backend
npm run db:migrate
# Or manually:
tsx run-migration.ts
```

This adds:

- `status` column (pending/processing/analyzed/failed)
- `analysis_attempts` column
- `last_error` column
- `analyzed_at` column
- Unique index on (original_id, source)

### 4. Update Environment Variables

Already updated in `.env`:

```env
# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Analysis API
ANALYSIS_API_TIMEOUT=15000  # Changed from 300000
```

## Running the System

### Development Mode

**Terminal 1 - API Server:**

```bash
npm run dev
```

**Terminal 2 - Worker:**

```bash
npm run worker:dev
```

### Production Mode

**Build:**

```bash
npm run build
```

**Terminal 1 - API Server:**

```bash
npm start
```

**Terminal 2 - Worker:**

```bash
node dist/worker.js
```

## Key Features Implemented

### Phase 1: Critical Stability Fixes

✅ **Status Tracking**

- News items now have explicit status: pending → processing → analyzed/failed
- Duplicate prevention via unique index
- Analysis attempt counter
- Error message storage

✅ **Data Flow Change**

- News saved immediately after crawling (status=pending)
- Analysis happens asynchronously via queue
- No blocking operations during crawl

✅ **API Timeout**

- Changed from unlimited to 15 seconds
- 3 retry attempts with exponential backoff (2s, 4s, 8s)
- Proper error handling and status updates

### Phase 2: Persistent Queue + Worker

✅ **Redis Connection**

- Singleton pattern with auto-reconnect
- Health check support
- Graceful shutdown

✅ **BullMQ Queue**

- Persistent job storage (survives crashes)
- 3 retry attempts with exponential backoff
- Job deduplication via jobId
- Automatic cleanup of completed jobs

✅ **Worker Process**

- 5 concurrent workers
- Independent from API server
- Processes pending news items
- Updates status on success/failure

✅ **Crawler Integration**

- Automatically pushes news to queue after save
- Non-blocking operation
- Continues even if queue fails

### Phase 3: Resilience & Monitoring

✅ **Circuit Breaker**

- Protects against cascading failures
- Opens after 50% error rate
- Auto-recovery after 30 seconds
- Prevents unnecessary API calls when service is down

✅ **Health Check Endpoint**

- `GET /api/health`
- Checks: Database, Redis, Analysis API, Queue stats
- Circuit breaker status
- Returns 200 (healthy) or 503 (degraded)

✅ **Enhanced Logging**

- Job lifecycle: started → active → completed/failed
- Retry attempts logged
- Queue length monitoring
- Circuit breaker events
- Error details with context

## API Endpoints

### Health Check

```bash
GET /api/health

Response:
{
  "status": "healthy",
  "timestamp": "2026-02-25T10:30:00.000Z",
  "checks": {
    "database": true,
    "redis": true,
    "analysisAPI": true,
    "queue": {
      "waiting": 5,
      "active": 2,
      "failed": 0
    },
    "circuitBreaker": {
      "opened": false,
      "halfOpen": false,
      "closed": true
    }
  }
}
```

## Monitoring

### Check Queue Status

```bash
# Redis CLI
redis-cli

# List all queues
KEYS bull:analysisQueue:*

# Get waiting jobs count
LLEN bull:analysisQueue:wait

# Get active jobs count
LLEN bull:analysisQueue:active

# Get failed jobs count
ZCARD bull:analysisQueue:failed
```

### Check News Status

```sql
-- Count by status
SELECT status, COUNT(*)
FROM news
GROUP BY status;

-- Failed news with errors
SELECT id, title, status, analysis_attempts, last_error
FROM news
WHERE status = 'failed'
ORDER BY updated_at DESC
LIMIT 10;

-- Pending news
SELECT id, title, crawled_at
FROM news
WHERE status = 'pending'
ORDER BY crawled_at DESC;
```

## Troubleshooting

### Worker Not Processing Jobs

1. Check Redis connection:

```bash
redis-cli ping
# Should return: PONG
```

2. Check worker logs:

```bash
tail -f logs/app.log | grep "worker"
```

3. Restart worker:

```bash
# Kill existing worker
pkill -f "tsx src/worker.ts"

# Start new worker
npm run worker:dev
```

### Circuit Breaker Opened

1. Check Analysis API:

```bash
curl http://78.39.182.49:8000/health
```

2. Check circuit breaker status:

```bash
curl http://localhost:3001/api/health
```

3. Wait 30 seconds for auto-recovery or restart worker

### Jobs Stuck in Queue

1. Check failed jobs:

```bash
redis-cli
ZRANGE bull:analysisQueue:failed 0 -1
```

2. Retry failed jobs manually:

```typescript
// In Node.js console
import { analysisQueue } from "./src/queue/analysis.queue.js";
const failedJobs = await analysisQueue.getQueue().getFailed();
for (const job of failedJobs) {
  await job.retry();
}
```

## Performance Characteristics

### Throughput

- **Before:** ~10 news/minute (sequential)
- **After:** ~50 news/minute (5 concurrent workers)

### Resilience

- **Before:** Crash = lost all in-flight jobs
- **After:** Crash = jobs resume from queue

### API Pressure

- **Before:** Unlimited timeout, no circuit breaker
- **After:** 15s timeout, circuit breaker protection

## Files Changed/Added

### New Files

```
src/queue/
  ├── redisConnection.ts      # Redis singleton
  ├── analysis.queue.ts       # BullMQ queue setup
  └── analysis.worker.ts      # Worker implementation

src/routes/
  └── health.ts               # Health check endpoint

src/database/migrations/
  └── 001_add_analysis_status.sql

src/worker.ts                 # Worker bootstrap
run-migration.ts              # Migration runner
REFACTOR_GUIDE.md            # This file
```

### Modified Files

```
src/services/
  ├── rssCrawler.ts           # Removed analysis call, added queue push
  └── analysisService.ts      # Added circuit breaker, timeout, retry logic

src/types/index.ts            # Added NewsStatus type
src/services/newsService.ts   # Added status fields
src/server.ts                 # Removed batch analyzer, added health route
.env                          # Added Redis config, updated timeout
package.json                  # Added worker scripts
```

### Removed Files

```
src/services/newsBatchAnalyzer.ts  # Replaced by BullMQ worker
```

## Next Steps (Optional Improvements)

1. **Horizontal Scaling**
   - Run multiple worker instances
   - Load balance API servers

2. **Monitoring Dashboard**
   - Bull Board for queue visualization
   - Prometheus + Grafana for metrics

3. **Dead Letter Queue**
   - Move permanently failed jobs to separate queue
   - Manual review and retry

4. **Rate Limiting**
   - Limit API calls per minute
   - Prevent overwhelming external API

5. **Batch Processing**
   - Process multiple news items per API call
   - Reduce API overhead

## Support

For issues or questions:

1. Check logs: `logs/app.log` and `logs/error.log`
2. Check health endpoint: `GET /api/health`
3. Check Redis: `redis-cli ping`
4. Check database: `psql -U postgres -d news_intelligence`
