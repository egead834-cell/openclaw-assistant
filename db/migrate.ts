import { Pool } from "pg";
import { readFileSync } from "fs";
import { join } from "path";

async function migrate() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is required");
  }

  const pool = new Pool({ connectionString: databaseUrl });

  try {
    const schemaPath = join(process.cwd(), "db", "schema.sql");
    const schemaSql = readFileSync(schemaPath, "utf-8");

    console.log("Running database migration...");
    await pool.query(schemaSql);
    console.log("Migration completed successfully.");
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
