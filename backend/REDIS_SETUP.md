# Redis High Availability Setup Guide

## Critical: Redis Persistence Configuration

The application relies on Redis for persistent job queue storage. **Jobs will be lost if Redis crashes without proper persistence configuration.**

## Recommended Configuration

### 1. Enable AOF (Append-Only File) Persistence

**Edit redis.conf:**

```conf
# Enable AOF
appendonly yes
appendfilename "appendonly.aof"

# AOF sync strategy (choose one):
# - always: Safest, slowest (fsync after every write)
# - everysec: Good balance (fsync every second) - RECOMMENDED
# - no: Fastest, least safe (let OS decide when to fsync)
appendfsync everysec

# Auto-rewrite AOF when it grows too large
auto-aof-rewrite-percentage 100
auto-aof-rewrite-min-size 64mb
```

### 2. Enable RDB Snapshots (Backup)

**Edit redis.conf:**

```conf
# Save snapshots
save 900 1      # After 900 sec (15 min) if at least 1 key changed
save 300 10     # After 300 sec (5 min) if at least 10 keys changed
save 60 10000   # After 60 sec if at least 10000 keys changed

# Snapshot filename
dbfilename dump.rdb

# Directory for persistence files
dir /var/lib/redis
```

### 3. Memory Management

```conf
# Maximum memory (adjust based on your system)
maxmemory 2gb

# Eviction policy (DO NOT evict - we need all jobs)
maxmemory-policy noeviction
```

## Verification

### Check Current Configuration

```bash
redis-cli CONFIG GET appendonly
redis-cli CONFIG GET save
redis-cli CONFIG GET maxmemory-policy
```

### Enable Persistence at Runtime (Temporary)

```bash
redis-cli CONFIG SET appendonly yes
redis-cli CONFIG SET save "900 1 300 10 60 10000"
```

**Note:** Runtime changes are lost on restart. Update redis.conf for permanent configuration.

### Verify Persistence Files

```bash
# Check if AOF file exists
ls -lh /var/lib/redis/appendonly.aof

# Check if RDB file exists
ls -lh /var/lib/redis/dump.rdb

# Monitor AOF rewrite
redis-cli INFO persistence
```

## Redis Sentinel (High Availability)

For production environments, consider Redis Sentinel for automatic failover.

### Sentinel Configuration

**sentinel.conf:**

```conf
# Monitor master
sentinel monitor mymaster 127.0.0.1 6379 2

# Master down after 5 seconds
sentinel down-after-milliseconds mymaster 5000

# Failover timeout
sentinel failover-timeout mymaster 10000

# Parallel syncs
sentinel parallel-syncs mymaster 1
```

### Start Sentinel

```bash
redis-sentinel /path/to/sentinel.conf
```

### Application Configuration

Update `.env` to use Sentinel:

```env
REDIS_SENTINELS=localhost:26379,localhost:26380,localhost:26381
REDIS_MASTER_NAME=mymaster
```

## Redis Cluster (Horizontal Scaling)

For very high throughput, consider Redis Cluster.

### Minimum Cluster Setup

- 3 master nodes
- 3 replica nodes (1 per master)

### Create Cluster

```bash
redis-cli --cluster create \
  127.0.0.1:7000 127.0.0.1:7001 127.0.0.1:7002 \
  127.0.0.1:7003 127.0.0.1:7004 127.0.0.1:7005 \
  --cluster-replicas 1
```

### Application Configuration

Update `.env`:

```env
REDIS_CLUSTER_NODES=localhost:7000,localhost:7001,localhost:7002
```

## Monitoring

### Key Metrics to Monitor

```bash
# Memory usage
redis-cli INFO memory

# Persistence status
redis-cli INFO persistence

# Replication status
redis-cli INFO replication

# Stats
redis-cli INFO stats
```

### Critical Alerts

Set up alerts for:

- Redis memory usage > 80%
- AOF rewrite failures
- RDB save failures
- Replication lag > 10 seconds
- Connection errors

## Backup Strategy

### Manual Backup

```bash
# Trigger RDB snapshot
redis-cli BGSAVE

# Copy persistence files
cp /var/lib/redis/dump.rdb /backup/redis-$(date +%Y%m%d).rdb
cp /var/lib/redis/appendonly.aof /backup/redis-aof-$(date +%Y%m%d).aof
```

### Automated Backup (Cron)

```bash
# Add to crontab
0 2 * * * /usr/local/bin/backup-redis.sh
```

**backup-redis.sh:**

```bash
#!/bin/bash
BACKUP_DIR="/backup/redis"
DATE=$(date +%Y%m%d-%H%M%S)

# Trigger snapshot
redis-cli BGSAVE

# Wait for completion
sleep 10

# Copy files
cp /var/lib/redis/dump.rdb "$BACKUP_DIR/dump-$DATE.rdb"
cp /var/lib/redis/appendonly.aof "$BACKUP_DIR/aof-$DATE.aof"

# Keep only last 7 days
find "$BACKUP_DIR" -name "*.rdb" -mtime +7 -delete
find "$BACKUP_DIR" -name "*.aof" -mtime +7 -delete
```

## Recovery

### Restore from Backup

```bash
# Stop Redis
sudo systemctl stop redis

# Replace persistence files
cp /backup/redis-20260225.rdb /var/lib/redis/dump.rdb
cp /backup/redis-aof-20260225.aof /var/lib/redis/appendonly.aof

# Set correct permissions
chown redis:redis /var/lib/redis/*

# Start Redis
sudo systemctl start redis
```

### Verify Recovery

```bash
# Check key count
redis-cli DBSIZE

# Check queue
redis-cli LLEN bull:analysisQueue:wait
```

## Troubleshooting

### AOF Corruption

```bash
# Check AOF integrity
redis-check-aof /var/lib/redis/appendonly.aof

# Fix corruption (truncates to last valid command)
redis-check-aof --fix /var/lib/redis/appendonly.aof
```

### RDB Corruption

```bash
# Check RDB integrity
redis-check-rdb /var/lib/redis/dump.rdb
```

### Out of Memory

```bash
# Check memory usage
redis-cli INFO memory

# Increase maxmemory
redis-cli CONFIG SET maxmemory 4gb

# Or clear old data (DANGEROUS - only if acceptable)
redis-cli FLUSHDB
```

## Production Checklist

- [ ] AOF persistence enabled
- [ ] RDB snapshots configured
- [ ] maxmemory-policy set to noeviction
- [ ] Persistence files backed up daily
- [ ] Monitoring alerts configured
- [ ] Redis Sentinel or Cluster for HA (optional)
- [ ] Backup restoration tested
- [ ] Disk space monitored (persistence files grow)

## Performance Tuning

### Optimize AOF Rewrite

```conf
# Reduce AOF rewrite frequency
auto-aof-rewrite-percentage 200
auto-aof-rewrite-min-size 128mb

# Disable AOF rewrite during RDB save
no-appendfsync-on-rewrite yes
```

### TCP Backlog

```conf
# Increase connection queue
tcp-backlog 511
```

### Disable Transparent Huge Pages

```bash
echo never > /sys/kernel/mm/transparent_hugepage/enabled
```

## Security

```conf
# Require password
requirepass your-strong-password-here

# Bind to specific interface
bind 127.0.0.1

# Disable dangerous commands
rename-command FLUSHDB ""
rename-command FLUSHALL ""
rename-command CONFIG ""
```

Update `.env`:

```env
REDIS_PASSWORD=your-strong-password-here
```
