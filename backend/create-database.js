import pg from "pg";

const { Client } = pg;

async function createDatabase() {
  // Connect to default postgres database
  const client = new Client({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "Aa@123456@",
    database: "postgres", // Connect to default database first
  });

  try {
    await client.connect();
    console.log("✅ Connected to PostgreSQL");

    // Check if database exists
    const checkDb = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = 'news_intelligence'"
    );

    if (checkDb.rows.length === 0) {
      // Create database
      await client.query("CREATE DATABASE news_intelligence");
      console.log('✅ Database "news_intelligence" created');
    } else {
      console.log('ℹ️  Database "news_intelligence" already exists');
    }

    await client.end();

    // Now connect to the new database and enable PostGIS
    const newsDbClient = new Client({
      host: "localhost",
      port: 5432,
      user: "postgres",
      password: "Aa@123456@",
      database: "news_intelligence",
    });

    await newsDbClient.connect();
    console.log("✅ Connected to news_intelligence database");

    // Enable PostGIS extension
    await newsDbClient.query("CREATE EXTENSION IF NOT EXISTS postgis");
    console.log("✅ PostGIS extension enabled");

    await newsDbClient.end();
    console.log("✅ Database setup complete!");
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

createDatabase();
