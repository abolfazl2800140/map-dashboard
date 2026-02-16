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

async function addBookmarksTables() {
  const client = await pool.connect();

  try {
    console.log("Adding bookmarks tables...");

    // Add updated_at column to user_news_edits if not exists
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'user_news_edits' AND column_name = 'updated_at'
        ) THEN
          ALTER TABLE user_news_edits 
          ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        END IF;
      END $$;
    `);

    // Add unique constraint to user_news_edits if not exists
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint 
          WHERE conname = 'user_news_edits_user_id_news_id_key'
        ) THEN
          ALTER TABLE user_news_edits 
          ADD CONSTRAINT user_news_edits_user_id_news_id_key 
          UNIQUE (user_id, news_id);
        END IF;
      END $$;
    `);

    // Create user_bookmarks table if not exists
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_bookmarks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        news_id UUID REFERENCES news(id) ON DELETE CASCADE,
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(user_id, news_id)
      );
    `);

    // Create indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user 
      ON user_bookmarks (user_id, created_at DESC);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_user_news_edits_user 
      ON user_news_edits (user_id, news_id);
    `);

    // Create trigger for user_news_edits updated_at
    await client.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_trigger 
          WHERE tgname = 'update_user_news_edits_updated_at'
        ) THEN
          CREATE TRIGGER update_user_news_edits_updated_at 
          BEFORE UPDATE ON user_news_edits 
          FOR EACH ROW 
          EXECUTE FUNCTION update_updated_at_column();
        END IF;
      END $$;
    `);

    console.log("✅ Bookmarks tables added successfully!");
  } catch (error) {
    console.error("❌ Error adding bookmarks tables:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

addBookmarksTables();
