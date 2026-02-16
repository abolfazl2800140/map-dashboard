import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  database: process.env.DB_NAME || "news_map_db",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
});

async function addUserTopicsTable() {
  const client = await pool.connect();

  try {
    console.log("Adding user_topics table...");

    // Create user_topics table if not exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_topics (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        label VARCHAR(255) NOT NULL,
        color VARCHAR(20),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(user_id, name)
      );
    `);

    // Create index
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_user_topics_user 
      ON user_topics (user_id);
    `);

    console.log("✅ user_topics table added successfully!");
  } catch (error) {
    console.error("❌ Error adding user_topics table:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

addUserTopicsTable();
