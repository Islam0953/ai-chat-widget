import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { corsMiddleware } from './middleware/cors';
import chatRouter from './routes/chat';
import knowledgeRouter from './routes/knowledge';
import adminRouter from './routes/admin';
import { initDatabase } from './services/database';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Middleware
app.use(corsMiddleware);
app.use(express.json({ limit: '5mb' }));

// Serve static files (widget.js)
app.use(express.static(path.join(__dirname, '../public')));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/chat', chatRouter);
app.use('/api/knowledge', knowledgeRouter);
app.use('/api/admin', adminRouter);

// Serve demo page
app.get('/', (_req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI Chat Widget - Demo</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; color: #1e293b; }
    .hero { max-width: 700px; margin: 80px auto; text-align: center; padding: 0 20px; }
    h1 { font-size: 2.5rem; margin-bottom: 12px; color: #0f172a; }
    p { font-size: 1.1rem; color: #64748b; line-height: 1.6; margin-bottom: 24px; }
    .badge { display: inline-block; background: #4F46E5; color: #fff; padding: 6px 14px; border-radius: 99px; font-size: 13px; font-weight: 500; margin-bottom: 20px; }
    code { background: #e2e8f0; padding: 2px 8px; border-radius: 6px; font-size: 0.9em; }
    .card { background: #fff; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); text-align: left; margin-top: 32px; }
    .card h3 { margin-bottom: 12px; font-size: 1.1rem; }
    .card pre { background: #0f172a; color: #e2e8f0; padding: 16px; border-radius: 8px; overflow-x: auto; font-size: 13px; line-height: 1.6; }
  </style>
</head>
<body>
  <div class="hero">
    <div class="badge">Live Demo</div>
    <h1>AI Chat Widget</h1>
    <p>A lightweight, embeddable AI-powered customer support chatbot. Click the chat bubble in the bottom-right corner to try it out.</p>
    <div class="card">
      <h3>Embed on your website</h3>
      <pre>&lt;script src="${process.env.BASE_URL || 'http://localhost:' + PORT}/widget.js"
  data-api-key="YOUR_API_KEY"
  data-color="#4F46E5"
  data-welcome="Hi! How can I help you?"&gt;
&lt;/script&gt;</pre>
    </div>
  </div>
  <script src="/widget.js"
    data-api-key="${process.env.DEMO_API_KEY || 'demo_key'}"
    data-color="#4F46E5"
    data-position="bottom-right"
    data-welcome="Hi! I'm an AI assistant. Ask me anything about this product!">
  </script>
</body>
</html>`);
});

// Initialize DB and start server
initDatabase();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`AI Chat Widget server running on http://localhost:${PORT}`);
  console.log(`Widget JS available at http://localhost:${PORT}/widget.js`);
});

export default app;
