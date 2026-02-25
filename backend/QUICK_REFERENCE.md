# Production Hardening - Quick Reference

## Deployment Commands

```bash
# 1. Run migrations
npm run db:migrate

# 2. Start services
npm run dev          # API (Terminal 1)
npm run worker:dev   # Worker (Terminal 2)

# 3. Verify health
curl http://localhost:3001/api/health | jq
```

## Health Check

```bash
# Full health check
curl http://localhost:3001/api/health | jq

# Worker status only
curl http://localhost:3001/api/health | jq '.checks.workers'

# Stuck jobs only
curl http://localhost:3001/api/health | jq '.checks.stuckJobs'
```

## Database Queries

```sql
-- Worker health
SELECT worker_id, status, last_seen_at, jobs_processed, jobs_failed
FROM worker_health;

-- Stuck jobs
SELECT id, title, status, updated_at, analysis_attempts
FROM news
WHERE status = 'processing'
AND updated_at < NOW() - INTERVAL '1 hour';

-- Job statistics
SELECT
  status,
  COUNT(*) as count,
  AVG(analysis_attempts) as avg_attempts
FROM news
GROUP BY status;
```

## Redis Commands

```bash
# Queue stats
redis-cli LLEN bull:analysisQueue:wait
redis-cli LLEN bull:analysisQueue:active
redis-cli ZCARD bull:analysisQueue:failed

# Persistence check
redis-cli CONFIG GET appendonly
redis-cli CONFIG GET save

# Memory usage
redis-cli INFO memory
```

## Log Monitoring

```bash
# Watch all logs
tail -f logs/app.log

# Job processing
tail -f logs/app.log | grep "Job"

# Errors only
tail -f logs/error.log

# Transaction rollbacks
grep "Transaction rollback" logs/app.log

# Stuck job recovery
grep "Stuck job recovered" logs/app.log

# Dead workers
grep "Marked workers as dead" logs/app.log
```

## Troubleshooting

### Worker Not Responding

```bash
# Check worker process
ps aux | grep worker

# Check heartbeat
psql -U postgres -d news_intelligence -c "
SELECT worker_id,
  EXTRACT(EPOCH FROM (NOW() - last_seen_at)) as seconds_ago
FROM worker_health;"

# Restart worker
pm2 restart worker
```

### Stuck Jobs

```sql
-- Find stuck jobs
SELECT id, title, status, updated_at
FROM news
WHERE status = 'processing'
AND updated_at < NOW() - INTERVAL '1 hour';

-- Manual recovery
UPDATE news
SET status = 'pending', last_error = 'Manual recovery'
WHERE status = 'processing'
AND updated_at < NOW() - INTERVAL '1 hour';
```

### Circuit Breaker Open

```bash
# Check status
curl http://localhost:3001/api/health | jq '.checks.circuitBreaker'

# Wait 30 seconds for auto-recovery
# Or restart worker
pm2 restart worker
```

## Configuration Values

| Setting                 | Value     | Location                     |
| ----------------------- | --------- | ---------------------------- |
| Circuit Breaker Timeout | 20000ms   | analysisService.ts:76        |
| Axios Timeout           | 15000ms   | analysisService.ts:58        |
| Worker Concurrency      | 5         | analysis.worker.ts:11        |
| Heartbeat Interval      | 30000ms   | workerHealthService.ts:9     |
| Dead Worker Threshold   | 120000ms  | workerHealthService.ts:9     |
| Stuck Job Recovery      | 600000ms  | stuckJobRecoveryService.ts:7 |
| Stuck Job Threshold     | 3600000ms | stuckJobRecoveryService.ts:8 |

## Alert Thresholds

| Metric           | Warning | Critical |
| ---------------- | ------- | -------- |
| Dead Workers     | > 0     | > 1      |
| Stuck Jobs       | > 5     | > 20     |
| Worker Heartbeat | > 60s   | > 120s   |
| Queue Backlog    | > 100   | > 500    |
| Failed Jobs      | > 5%    | > 10%    |

## Emergency Procedures

### Complete System Restart

```bash
pm2 stop all
redis-cli FLUSHALL  # CAUTION: Clears all data
npm run db:migrate
pm2 start all
```

### Rollback Deployment

```bash
git revert HEAD
npm run build
pm2 restart all
```

### Clear Failed Jobs

```bash
redis-cli ZREMRANGEBYRANK bull:analysisQueue:failed 0 -1
```

### Reset Worker Health

```sql
DELETE FROM worker_health;
-- Workers will re-register on next heartbeat
```

## Performance Monitoring

```bash
# Job processing rate (per minute)
psql -U postgres -d news_intelligence -c "
SELECT COUNT(*) as jobs_last_minute
FROM news
WHERE crawled_at > NOW() - INTERVAL '1 minute';"

# Worker efficiency
psql -U postgres -d news_intelligence -c "
SELECT
  worker_id,
  jobs_processed,
  jobs_failed,
  ROUND(100.0 * jobs_processed / NULLIF(jobs_processed + jobs_failed, 0), 2) as success_rate
FROM worker_health;"

# Queue backlog trend
redis-cli --csv LLEN bull:analysisQueue:wait
```

## Files Changed

### Modified

- `src/services/analysisService.ts`
- `src/queue/analysis.worker.ts`
- `src/worker.ts`
- `src/routes/health.ts`
- `package.json`

### Created

- `src/services/workerHealthService.ts`
- `src/services/stuckJobRecoveryService.ts`
- `src/database/migrations/002_add_worker_health.sql`
- `run-migrations.ts`
- `PRODUCTION_HARDENING.md`
- `DEPLOYMENT_NOTES.md`
- `REDIS_SETUP.md`
- `HARDENING_SUMMARY.md`
- `QUICK_REFERENCE.md`

## Key Features

✅ Transaction safety (ACID compliance)
✅ Worker health monitoring (30s heartbeat)
✅ Stuck job recovery (10 min interval)
✅ Race condition protection (row locking)
✅ Circuit breaker fix (20s timeout)
✅ Enhanced health checks
✅ Comprehensive logging
✅ Redis persistence ready

## Contact

For issues:

1. Check logs: `logs/app.log`
2. Check health: `curl http://localhost:3001/api/health`
3. Check database: `psql -U postgres -d news_intelligence`
4. Check Redis: `redis-cli ping`
