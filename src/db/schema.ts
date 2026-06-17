import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// Users table (primary user registry)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  name: text('name'), // User's custom or manual name
  role: text('role').default('user'), // 'creator' / 'admin' / 'user'
  createdAt: timestamp('created_at').defaultNow(),
});

// Conversations / Sessions table
export const sessions = pgTable('sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// Chat Messages table
export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  sessionId: integer('session_id')
    .references(() => sessions.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull(), // 'user' or 'assistant'
  content: text('content').notNull(),
  reasoning: text('reasoning'), // Lola's step-by-step thinking
  searchResults: text('search_results'), // Serialized HTML summaries or web queries
  createdAt: timestamp('created_at').defaultNow(),
});

// Memory elements
export const memories = pgTable('memories', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  content: text('content').notNull(),
  category: text('category').default('fact'), // 'fact', 'preference', 'behavior', 'summary'
  searchTokens: text('search_tokens'), // Text words for fuzzy text matching
  createdAt: timestamp('created_at').defaultNow(),
});

// Experiential learnings (learned insights)
export const learnings = pgTable('learnings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  insight: text('insight').notNull(),
  experienceSource: text('experience_source').notNull(), // summary of dialogue trigger
  createdAt: timestamp('created_at').defaultNow(),
});

// Lola settings and behaviors taught by creator
export const systemSettings = pgTable('system_settings', {
  id: serial('id').primaryKey(),
  ownerName: text('owner_name').default('Creator'),
  customDirectives: text('custom_directives'), // Custom behaviors taught by Owner
  activeModel: text('active_model').default('Gemini 3.5 Flash (Latest)'),
  discordBotToken: text('discord_bot_token'),
  discordStatus: text('discord_status').default('offline'),
  discordPrefix: text('discord_prefix').default('lola!'),
  discordWebhook: text('discord_webhook'),
});

// Define relations for drizzle
export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  memories: many(memories),
  learnings: many(learnings),
}));

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  session: one(sessions, {
    fields: [messages.sessionId],
    references: [sessions.id],
  }),
}));

export const memoriesRelations = relations(memories, ({ one }) => ({
  user: one(users, {
    fields: [memories.userId],
    references: [users.id],
  }),
}));

export const learningsRelations = relations(learnings, ({ one }) => ({
  user: one(users, {
    fields: [learnings.userId],
    references: [users.id],
  }),
}));
