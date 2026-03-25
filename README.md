# AI Chat Widget

A lightweight, embeddable AI-powered customer support chatbot that any business can add to their website with a single script tag. Powered by OpenAI GPT-4, with a built-in knowledge base, conversation history, and admin dashboard.

![Demo Screenshot Placeholder](https://via.placeholder.com/800x500?text=AI+Chat+Widget+Demo)

---

## Quick Start (Embed in 2 Minutes)

### 1. Add the script tag to your website

```html
<script src="https://your-domain.com/widget.js"
  data-api-key="sk_your_api_key_here"
  data-color="#4F46E5"
  data-position="bottom-right"
  data-welcome="Hi! How can I help you today?">
</script>
```

Place this before the closing `</body>` tag on any page. That's it — the chat bubble appears automatically.

### 2. Get your API key

Your API key is provided when your account is created. Contact the admin or use the admin API to generate one.

---

## Server Setup

### Option A: Docker (Recommended)

```bash
# Clone the repository
git clone <repo-url> ai-chat-widget
cd ai-chat-widget

# Create your environment file
cp .env.example .env
# Edit .env and add your OpenAI API key

# Start with Docker Compose
docker compose up -d
```

The server will be running at `http://localhost:3000`.

### Option B: Manual Setup

```bash
# Install widget dependencies and build
cd widget
npm install
npm run build
cd ..

# Install server dependencies
cd server
npm install

# Create environment file
cp ../.env.example ../.env
# Edit ../.env and add your OPENAI_API_KEY

# Start the server
npm run dev
```

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | Yes | — | Your OpenAI API key |
| `PORT` | No | `3000` | Server port |
| `BASE_URL` | No | `http://localhost:3000` | Public URL of your server |
| `ADMIN_SECRET` | No | `admin_secret_change_me` | Secret for admin API access |
| `DEMO_API_KEY` | No | `demo_key` | API key for the demo page |
| `DB_PATH` | No | `./data/chat.db` | SQLite database file path |

---

## Customization Options

All options are set via `data-*` attributes on the script tag:

| Attribute | Default | Description |
|-----------|---------|-------------|
| `data-api-key` | *required* | Client API key for authentication |
| `data-api-url` | Script origin | Backend API URL (auto-detected from script src) |
| `data-color` | `#4F46E5` | Primary color (hex) |
| `data-position` | `bottom-right` | Widget position: `bottom-right` or `bottom-left` |
| `data-welcome` | `Hi! How can I help you today?` | Welcome message |
| `data-title` | `Chat Support` | Header title |
| `data-subtitle` | `We typically reply within minutes` | Header subtitle |
| `data-avatar` | Default icon | URL to avatar image |
| `data-placeholder` | `Type your message...` | Input placeholder text |

### Programmatic Initialization

```html
<script src="https://your-domain.com/widget.js"></script>
<script>
  const widget = new AIChatWidget({
    apiKey: 'sk_your_key',
    apiUrl: 'https://your-domain.com',
    color: '#10B981',
    position: 'bottom-left',
    welcomeMessage: 'Hello! Need help?',
    title: 'Acme Support',
    subtitle: 'Online now',
  });
</script>
```

---

## API Documentation

### Chat

**Send a message:**

```
POST /api/chat
Headers: X-API-Key: sk_your_api_key
Body: { "message": "How do I reset my password?", "conversationId": null }
Response: { "message": "To reset your password...", "conversationId": "uuid" }
```

Pass `conversationId` from previous responses to continue a conversation.

### Knowledge Base

All knowledge base endpoints require the `X-API-Key` header.

**List entries:**
```
GET /api/knowledge
```

**Add entry:**
```
POST /api/knowledge
Body: { "title": "Return Policy", "content": "We offer 30-day returns...", "category": "policies" }
```

**Update entry:**
```
PUT /api/knowledge/:id
Body: { "title": "Updated Title", "content": "Updated content..." }
```

**Delete entry:**
```
DELETE /api/knowledge/:id
```

**Upload file:**
```
POST /api/knowledge/upload
Content-Type: multipart/form-data
Field: file (text/plain, text/markdown, text/csv, application/json)
Field: title (optional)
Field: category (optional)
```

### Admin Endpoints

All admin endpoints require: `Authorization: Bearer YOUR_ADMIN_SECRET`

**Manage clients:**
```
GET    /api/admin/clients                         # List all clients
POST   /api/admin/clients                         # Create client { name, systemPrompt?, model?, maxTokens? }
PUT    /api/admin/clients/:id                     # Update client
DELETE /api/admin/clients/:id                     # Delete client
```

**View conversations:**
```
GET /api/admin/clients/:id/conversations          # List conversations
GET /api/admin/conversations/:id/messages          # Get conversation messages
```

**Analytics:**
```
GET /api/admin/clients/:id/analytics?days=30       # Get client analytics
```

### Health Check

```
GET /api/health
Response: { "status": "ok", "timestamp": "2025-01-01T00:00:00.000Z" }
```

---

## Architecture

```
┌─────────────────┐     ┌──────────────────────┐     ┌──────────┐
│  Client Website  │────▶│  Express API Server   │────▶│  OpenAI  │
│  (widget.js)     │◀────│  + SQLite Database    │◀────│  GPT-4   │
└─────────────────┘     └──────────────────────┘     └──────────┘
                              │
                         Knowledge Base
                         (RAG Context)
```

- **Widget**: Vanilla TypeScript, zero dependencies, <15KB minified. Injected via single script tag with CSS-in-JS.
- **Server**: Express + TypeScript + SQLite. Handles chat, knowledge base CRUD, admin dashboard, and analytics.
- **AI**: OpenAI GPT-4 with RAG (Retrieval-Augmented Generation) from the client's knowledge base.

---

## Pricing Guide (For Selling to Clients)

| Plan | Price | Includes |
|------|-------|----------|
| **Starter** | $300 one-time | Widget setup, 1,000 chats/month, basic customization, email support |
| **Professional** | $800 one-time | Everything in Starter + 10,000 chats/month, analytics dashboard, knowledge base management, priority support |
| **Enterprise** | $1,500 one-time | Everything in Professional + unlimited chats, custom AI training, dedicated support, white-label option |

**Recurring revenue options:**
- Monthly maintenance: $50-150/month
- Knowledge base updates: $100/update batch
- Custom integrations: $200-500 per integration

---

## Development

```bash
# Widget development (with auto-rebuild)
cd widget && npm run watch

# Server development (with auto-restart)
cd server && npm run dev
```

## Tech Stack

- **Widget**: Vanilla TypeScript, esbuild, zero runtime dependencies
- **Server**: Express, TypeScript, SQLite (better-sqlite3), OpenAI SDK
- **Deployment**: Docker, Docker Compose

## License

MIT
