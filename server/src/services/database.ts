import Database from 'better-sqlite3';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const DB_PATH = process.env.DB_PATH || path.resolve(__dirname, '../../data/chat.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    const fs = require('fs');
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function initDatabase(): void {
  const conn = getDb();

  conn.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      api_key TEXT UNIQUE NOT NULL,
      system_prompt TEXT NOT NULL DEFAULT 'You are a helpful AI customer support assistant. Be concise, friendly, and professional.',
      model TEXT NOT NULL DEFAULT 'gpt-4o-mini',
      max_tokens INTEGER NOT NULL DEFAULT 500,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_message_at TEXT NOT NULL DEFAULT (datetime('now')),
      metadata TEXT DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS knowledge_base (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT DEFAULT 'general',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS analytics (
      id TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      data TEXT DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_conversations_client ON conversations(client_id);
    CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
    CREATE INDEX IF NOT EXISTS idx_knowledge_client ON knowledge_base(client_id);
    CREATE INDEX IF NOT EXISTS idx_analytics_client ON analytics(client_id);
    CREATE INDEX IF NOT EXISTS idx_clients_api_key ON clients(api_key);
  `);

  // Create demo client if it doesn't exist
  const demoKey = process.env.DEMO_API_KEY || 'demo_key';
  const existing = conn
    .prepare('SELECT id FROM clients WHERE api_key = ?')
    .get(demoKey);

  if (!existing) {
    conn
      .prepare(
        'INSERT INTO clients (id, name, api_key, system_prompt) VALUES (?, ?, ?, ?)'
      )
      .run(
        'demo',
        'Demo Client',
        demoKey,
        'You are a helpful AI customer support assistant for a demo website. Be concise, friendly, and professional. If asked about pricing, say to contact sales.'
      );

    // Insert some demo knowledge base entries
    const kbInsert = conn.prepare(
      'INSERT INTO knowledge_base (id, client_id, title, content, category) VALUES (?, ?, ?, ?, ?)'
    );

    kbInsert.run(
      uuidv4(),
      'demo',
      'What is AI Chat Widget?',
      'AI Chat Widget is a lightweight, embeddable customer support chatbot powered by AI. It can be added to any website with a single script tag and provides instant, intelligent responses to customer questions.',
      'product'
    );

    kbInsert.run(
      uuidv4(),
      'demo',
      'How do I install the widget?',
      'Simply add a single script tag to your website HTML. Copy the embed code from your dashboard, paste it before the closing </body> tag, and the chat widget will appear automatically. No coding required.',
      'setup'
    );

    kbInsert.run(
      uuidv4(),
      'demo',
      'What are the pricing plans?',
      'We offer three plans: Starter ($300/one-time) for small businesses with up to 1,000 chats/month, Professional ($800/one-time) for growing businesses with 10,000 chats/month and analytics, and Enterprise ($1,500/one-time) for unlimited chats with priority support and custom integrations.',
      'pricing'
    );
  }

  console.log('Database initialized at', DB_PATH);
}

// ---- Client operations ----

export function getClientByApiKey(apiKey: string): any {
  const row = getDb()
    .prepare(
      'SELECT id, name, api_key as apiKey, system_prompt as systemPrompt, model, max_tokens as maxTokens, created_at as createdAt FROM clients WHERE api_key = ?'
    )
    .get(apiKey);
  return row || null;
}

export function getAllClients(): any[] {
  return getDb()
    .prepare(
      'SELECT id, name, api_key as apiKey, system_prompt as systemPrompt, model, max_tokens as maxTokens, created_at as createdAt FROM clients'
    )
    .all();
}

export function createClient(
  name: string,
  systemPrompt?: string,
  model?: string,
  maxTokens?: number
): any {
  const id = uuidv4();
  const apiKey = 'sk_' + uuidv4().replace(/-/g, '');

  getDb()
    .prepare(
      'INSERT INTO clients (id, name, api_key, system_prompt, model, max_tokens) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      id,
      name,
      apiKey,
      systemPrompt || 'You are a helpful AI customer support assistant. Be concise, friendly, and professional.',
      model || 'gpt-4o-mini',
      maxTokens || 500
    );

  return { id, name, apiKey, systemPrompt, model, maxTokens };
}

export function updateClient(
  id: string,
  updates: { name?: string; systemPrompt?: string; model?: string; maxTokens?: number }
): boolean {
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.name !== undefined) {
    fields.push('name = ?');
    values.push(updates.name);
  }
  if (updates.systemPrompt !== undefined) {
    fields.push('system_prompt = ?');
    values.push(updates.systemPrompt);
  }
  if (updates.model !== undefined) {
    fields.push('model = ?');
    values.push(updates.model);
  }
  if (updates.maxTokens !== undefined) {
    fields.push('max_tokens = ?');
    values.push(updates.maxTokens);
  }

  if (fields.length === 0) return false;

  values.push(id);
  const result = getDb()
    .prepare(`UPDATE clients SET ${fields.join(', ')} WHERE id = ?`)
    .run(...values);

  return result.changes > 0;
}

export function deleteClient(id: string): boolean {
  const result = getDb().prepare('DELETE FROM clients WHERE id = ?').run(id);
  return result.changes > 0;
}

// ---- Conversation operations ----

export function getOrCreateConversation(
  conversationId: string | null,
  clientId: string
): string {
  if (conversationId) {
    const existing = getDb()
      .prepare('SELECT id FROM conversations WHERE id = ? AND client_id = ?')
      .get(conversationId, clientId);

    if (existing) {
      getDb()
        .prepare("UPDATE conversations SET last_message_at = datetime('now') WHERE id = ?")
        .run(conversationId);
      return conversationId;
    }
  }

  const id = uuidv4();
  getDb()
    .prepare('INSERT INTO conversations (id, client_id) VALUES (?, ?)')
    .run(id, clientId);
  return id;
}

export function getConversationMessages(conversationId: string): any[] {
  return getDb()
    .prepare(
      'SELECT id, role, content, created_at as createdAt FROM messages WHERE conversation_id = ? ORDER BY created_at ASC'
    )
    .all(conversationId);
}

export function addMessageToConversation(
  conversationId: string,
  role: string,
  content: string
): string {
  const id = uuidv4();
  getDb()
    .prepare(
      'INSERT INTO messages (id, conversation_id, role, content) VALUES (?, ?, ?, ?)'
    )
    .run(id, conversationId, role, content);
  return id;
}

export function getClientConversations(
  clientId: string,
  limit = 50,
  offset = 0
): any[] {
  return getDb()
    .prepare(
      `SELECT c.id, c.started_at as startedAt, c.last_message_at as lastMessageAt,
       (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id) as messageCount,
       (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY created_at ASC LIMIT 1) as firstMessage
       FROM conversations c WHERE c.client_id = ?
       ORDER BY c.last_message_at DESC LIMIT ? OFFSET ?`
    )
    .all(clientId, limit, offset);
}

// ---- Knowledge base operations ----

export function getKnowledgeBase(clientId: string): any[] {
  return getDb()
    .prepare(
      'SELECT id, title, content, category, created_at as createdAt, updated_at as updatedAt FROM knowledge_base WHERE client_id = ? ORDER BY created_at DESC'
    )
    .all(clientId);
}

export function addKnowledgeEntry(
  clientId: string,
  title: string,
  content: string,
  category?: string
): any {
  const id = uuidv4();
  getDb()
    .prepare(
      'INSERT INTO knowledge_base (id, client_id, title, content, category) VALUES (?, ?, ?, ?, ?)'
    )
    .run(id, clientId, title, content, category || 'general');

  return { id, clientId, title, content, category: category || 'general' };
}

export function updateKnowledgeEntry(
  id: string,
  clientId: string,
  updates: { title?: string; content?: string; category?: string }
): boolean {
  const fields: string[] = [];
  const values: any[] = [];

  if (updates.title !== undefined) {
    fields.push('title = ?');
    values.push(updates.title);
  }
  if (updates.content !== undefined) {
    fields.push('content = ?');
    values.push(updates.content);
  }
  if (updates.category !== undefined) {
    fields.push('category = ?');
    values.push(updates.category);
  }

  if (fields.length === 0) return false;

  fields.push("updated_at = datetime('now')");
  values.push(id, clientId);

  const result = getDb()
    .prepare(`UPDATE knowledge_base SET ${fields.join(', ')} WHERE id = ? AND client_id = ?`)
    .run(...values);

  return result.changes > 0;
}

export function deleteKnowledgeEntry(id: string, clientId: string): boolean {
  const result = getDb()
    .prepare('DELETE FROM knowledge_base WHERE id = ? AND client_id = ?')
    .run(id, clientId);
  return result.changes > 0;
}

// ---- Analytics ----

export function logAnalytics(
  clientId: string,
  eventType: string,
  data?: any
): void {
  getDb()
    .prepare(
      'INSERT INTO analytics (id, client_id, event_type, data) VALUES (?, ?, ?, ?)'
    )
    .run(uuidv4(), clientId, eventType, JSON.stringify(data || {}));
}

export function getAnalytics(
  clientId: string,
  days = 30
): {
  totalConversations: number;
  totalMessages: number;
  avgMessagesPerConversation: number;
  recentActivity: any[];
} {
  const conn = getDb();

  const totalConversations = (
    conn
      .prepare(
        "SELECT COUNT(*) as count FROM conversations WHERE client_id = ? AND started_at >= datetime('now', ?)"
      )
      .get(clientId, `-${days} days`) as any
  ).count;

  const totalMessages = (
    conn
      .prepare(
        `SELECT COUNT(*) as count FROM messages m
         JOIN conversations c ON m.conversation_id = c.id
         WHERE c.client_id = ? AND m.created_at >= datetime('now', ?)`
      )
      .get(clientId, `-${days} days`) as any
  ).count;

  const recentActivity = conn
    .prepare(
      `SELECT DATE(created_at) as date, COUNT(*) as count
       FROM analytics WHERE client_id = ? AND created_at >= datetime('now', ?)
       GROUP BY DATE(created_at) ORDER BY date DESC LIMIT 30`
    )
    .all(clientId, `-${days} days`);

  return {
    totalConversations,
    totalMessages,
    avgMessagesPerConversation:
      totalConversations > 0
        ? Math.round((totalMessages / totalConversations) * 10) / 10
        : 0,
    recentActivity,
  };
}
