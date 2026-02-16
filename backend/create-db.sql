-- Create database if not exists
SELECT 'CREATE DATABASE news_intelligence'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'news_intelligence')\gexec