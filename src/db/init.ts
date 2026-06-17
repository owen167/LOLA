import { db } from './index.ts';

export async function initializeDatabase() {
  console.log('Initiating local SQL database table sync...');
  try {
    // 1. Create users table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        uid TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL,
        name TEXT,
        role TEXT DEFAULT 'user',
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 2. Create sessions table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS sessions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 3. Create messages table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        reasoning TEXT,
        search_results TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 4. Create memories table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS memories (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        content TEXT NOT NULL,
        category TEXT DEFAULT 'fact',
        search_tokens TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 5. Create learnings table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS learnings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        insight TEXT NOT NULL,
        experience_source TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 6. Create system settings table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS system_settings (
        id SERIAL PRIMARY KEY,
        owner_name TEXT DEFAULT 'Creator',
        custom_directives TEXT,
        active_model TEXT DEFAULT 'Qwen3 8B (Local)',
        discord_bot_token TEXT,
        discord_status TEXT DEFAULT 'offline',
        discord_prefix TEXT DEFAULT 'lola!',
        discord_webhook TEXT
      );
    `);

    // 7. Seed default settings if empty
    const settingsCount = await db.execute(`SELECT COUNT(*) as count FROM system_settings;`);
    const count = parseInt((settingsCount as any).rows[0]?.count || '0', 10);
    if (count === 0) {
      await db.execute(`
        INSERT INTO system_settings (owner_name, active_model, custom_directives)
        VALUES ('Creator', 'Qwen3 8B (Local)', 'Be cute, smart, and helpful. Always greet the user warmly.');
      `);
      console.log('Seeded default system settings for Lola.');
    }

    console.log('SQL Database sync completed successfully!');
  } catch (error) {
    console.error('Failed to initialize database tables:', error);
    throw error;
  }
}
