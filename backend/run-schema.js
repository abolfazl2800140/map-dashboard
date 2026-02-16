import pg from "pg";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const { Client } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runSchema() {
  const client = new Client({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "Aa@123456@",
    database: "news_intelligence",
  });

  try {
    await client.connect();
    console.log("✅ Connected to database");

    // Read schema file
    const schemaPath = join(__dirname, "src", "database", "schema.sql");
    const schema = readFileSync(schemaPath, "utf8");

    // Execute schema
    await client.query(schema);
    console.log("✅ Schema executed successfully");

    await client.end();
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
}

runSchema();
