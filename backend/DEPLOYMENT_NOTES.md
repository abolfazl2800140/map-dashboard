# Production Hardening - Deployment Notes

## Pre-Deployment Checklist

- [ ] Backup current database
- [ ] Backup Redis data
- [ ] Test migrations on staging
- [ ] Review Redis persistence config
- [ ] Verify monitoring alerts
- [ ] Document rollback procedure

## Deployment Steps

### Step 1: Database Migrations (5 minutes)

```bash
# Backup database first
pg_dump -U postgres news_intelligence > backup_$(date +%Y%m%d).sql

# Run migrations
npm run db:migrate

# Verify tables created
psql -U postgres -d news_intelligence -c "\dt worker_health"
```

**Expected Output:**

```
Running migration: 001_add_analysis_status.sql
✓ Migration completed: 001_add_analysis_status.sql
Running migration: 002_add_worker_health.sql
✓ Migration completed: 002_add_worker_health.sql
All migrations completed successfully
```

### Step 2: Redis Configuration (10 minutes)

**Edit /etc/redis/redis.conf:**

```bash
sudo nano /etc/redis/redis.conf
```

**Add/Update:**

```conf
# Persistence
appendonly yes
appendfsync everysec
save 900 1 300 10 60 10000

# Memory
maxmemory 2gb
maxmemory-policy noeviction

# Performance
tcp-backlog 511
```

**Restart Redis:**

```bash
sudo systemctl restart redis
sudo systemctl status redis
```

**Verify:**

```bash
redis-cli CONFIG GET appendonly
# Expected: 1) "appendonly" 2) "yes"

redis-cli CONFIG GET save
# Expected: 1) "save" 2) "900 1 300 10 60 10000"
```

### Step 3: Stop Current Services (2 minutes)

```bash
# If using PM2
pm2 stop api
pm2 stop worker

# Or manual
pkill -f "node dist/server.js"
pkill -f "node dist/worker.js"
```

### Step 4: Deploy New Code (5 minutes)

```bash
# Pull latest code
git pull origin main

# Install dependencies (if needed)
npm install

# Build
npm run build

# Verify build
ls -la dist/
```

### Step 5: Start Services (2 minutes)

**Option A: PM2 (Recommended)**

```bash
# Start API server
pm2 start dist/server.js --name api

# Start worker
pm2 start dist/worker.js --name worker

# Save PM2 config
pm2 save

# View logs
pm2 logs
```

**Option B: Manual**

```bash
# Terminal 1 - API
npm start

# Terminal 2 - Worker
node dist/worker.js
```

### Step 6: Verify Deployment (5 minutes)

**1. Check Health Endpoint:**

```bash
curl http://localhost:3001/api/health | jq
```

**Expected:**

```json
{
  "status": "healthy",
  "checks": {
    "database": true,
    "redis": true,
    "workers": {
      "total": 1,
      "alive": 1,
      "dead": 0
    }
  }
}
```

**2. Check Worker Health:**

```sql
psql -U postgres -d news_intelligence

SELECT worker_id, status, last_seen_at, jobs_processed
FROM worker_health;
```

**Expected:**

```
worker_id              | status | last_seen_at        | jobs_processed
-----------------------|--------|---------------------|---------------
worker-hostname-12345  | idle   | 2026-02-25 10:30:00 | 0
```

**3. Check Logs:**

```bash
# PM2
pm2 logs --lines 50

# Or manual
tail -f logs/app.log
```

**Look for:**

```
Worker health monitoring started
Stuck job recovery service started
Analysis worker started successfully
```

**4. Test Job Processing:**

```bash
# Trigger a crawl
curl -X POST http://localhost:3001/api/crawl/trigger

# Watch logs
tail -f logs/app.log | grep "Job"
```

**Expected:**

```
Job start: { newsId: '...', attempt: 1 }
Job success: { newsId: '...', attempt: 1 }
```

## Post-Deployment Monitoring (First 24 Hours)

### Hour 1: Critical Monitoring

```bash
# Check every 5 minutes
watch -n 300 'curl -s http://localhost:3001/api/health | jq ".checks.workers"'
```

**Monitor:**

- Worker heartbeat updating
- No dead workers
- Jobs processing successfully
- No stuck jobs

### Hour 2-4: Performance Monitoring

```sql
-- Check job processing rate
SELECT
  COUNT(*) as total_jobs,
  COUNT(*) FILTER (WHERE status = 'analyzed') as completed,
  COUNT(*) FILTER (WHERE status = 'failed') as failed,
  COUNT(*) FILTER (WHERE status = 'processing') as processing
FROM news
WHERE crawled_at > NOW() - INTERVAL '1 hour';
```

**Expected:**

- Processing rate: ~20-30 jobs/hour
- Failed rate: < 5%
- No jobs stuck in processing

### Hour 4-24: Stability Monitoring

```bash
# Check for errors
grep -i "error" logs/error.log | tail -20

# Check for transaction rollbacks
grep "Transaction rollback" logs/app.log

# Check stuck job recovery
grep "Stuck job recovered" logs/app.log
```

## Rollback Procedure

### If Critical Issues Occur

**1. Stop New Services:**

```bash
pm2 stop api
pm2 stop worker
```

**2. Revert Code:**

```bash
git revert HEAD
npm run build
```

**3. Revert Database (if needed):**

```sql
-- Only if migrations cause issues
DROP TABLE IF EXISTS worker_health CASCADE;
```

**4. Restore Previous Version:**

```bash
pm2 start dist/server.js --name api
pm2 start dist/worker.js --name worker
```

**5. Verify Rollback:**

```bash
curl http://localhost:3001/api/health
```

## Common Issues & Solutions

### Issue 1: Worker Not Registering

**Symptom:**

```json
{
  "workers": {
    "total": 0,
    "alive": 0
  }
}
```

**Solution:**

```bash
# Check worker logs
pm2 logs worker

# Verify database connection
psql -U postgres -d news_intelligence -c "SELECT 1"

# Restart worker
pm2 restart worker
```

### Issue 2: Stuck Jobs Not Recovering

**Symptom:**

```sql
SELECT COUNT(*) FROM news WHERE status = 'processing';
-- Returns > 0 after 1 hour
```

**Solution:**

```bash
# Check stuck job recovery service
grep "Stuck job recovery" logs/app.log

# Manually trigger recovery
psql -U postgres -d news_intelligence

UPDATE news
SET status = 'pending', last_error = 'Manual recovery'
WHERE status = 'processing'
AND updated_at < NOW() - INTERVAL '1 hour';
```

### Issue 3: Transaction Deadlocks

**Symptom:**

```
ERROR: deadlock detected
```

**Solution:**

```sql
-- Check for long-running transactions
SELECT pid, state, query_start, query
FROM pg_stat_activity
WHERE state != 'idle'
AND query_start < NOW() - INTERVAL '5 minutes';

-- Kill if necessary
SELECT pg_terminate_backend(pid);
```

### Issue 4: Redis Connection Errors

**Symptom:**

```
Redis connection error: ECONNREFUSED
```

**Solution:**

```bash
# Check Redis status
sudo systemctl status redis

# Restart Redis
sudo systemctl restart redis

# Verify connection
redis-cli ping
```

## Performance Benchmarks

### Expected Metrics (After Deployment)

| Metric              | Target  | Acceptable | Critical |
| ------------------- | ------- | ---------- | -------- |
| Job Processing Rate | 24/min  | 20/min     | < 15/min |
| Worker Heartbeat    | < 30s   | < 60s      | > 120s   |
| Stuck Jobs          | 0       | < 5        | > 20     |
| Failed Jobs         | < 2%    | < 5%       | > 10%    |
| API Response Time   | < 100ms | < 200ms    | > 500ms  |
| Queue Backlog       | < 50    | < 100      | > 500    |

### Monitoring Commands

```bash
# Job processing rate
psql -U postgres -d news_intelligence -c "
SELECT
  COUNT(*) FILTER (WHERE crawled_at > NOW() - INTERVAL '1 minute') as jobs_per_minute
FROM news;"

# Worker health
psql -U postgres -d news_intelligence -c "
SELECT worker_id, status,
  EXTRACT(EPOCH FROM (NOW() - last_seen_at)) as seconds_since_heartbeat
FROM worker_health;"

# Queue backlog
redis-cli LLEN bull:analysisQueue:wait

# Failed jobs
redis-cli ZCARD bull:analysisQueue:failed
```

## Success Criteria

✅ All migrations completed without errors
✅ Worker heartbeat updating every 30 seconds
✅ Health endpoint returns 200 status
✅ Jobs processing at expected rate
✅ No stuck jobs after 1 hour
✅ No transaction rollback errors
✅ Redis persistence verified
✅ Logs show no critical errors

## Support Contacts

**If deployment fails:**

1. Check logs: `logs/app.log` and `logs/error.log`
2. Review health endpoint: `curl http://localhost:3001/api/health`
3. Check database: `psql -U postgres -d news_intelligence`
4. Verify Redis: `redis-cli ping`

**Emergency Rollback:**

```bash
# Quick rollback script
./rollback.sh
```

## Next Steps After Successful Deployment

1. **Monitor for 24 hours** - Watch for any anomalies
2. **Review logs daily** - Check for patterns or issues
3. **Optimize if needed** - Adjust concurrency or batch sizes
4. **Document learnings** - Update runbooks with any issues found
5. **Plan scaling** - Consider horizontal scaling if needed

## Deployment Timeline

- **Preparation:** 30 minutes
- **Execution:** 30 minutes
- **Verification:** 30 minutes
- **Monitoring:** 24 hours
- **Total:** ~25 hours

## Sign-off

- [ ] Database migrations verified
- [ ] Redis persistence configured
- [ ] Services started successfully
- [ ] Health checks passing
- [ ] Monitoring alerts configured
- [ ] Rollback procedure tested
- [ ] Documentation updated

**Deployed by:** ********\_********
**Date:** ********\_********
**Time:** ********\_********
**Version:** ********\_********
