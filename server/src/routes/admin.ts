import { Router } from 'express';
import { authenticateAdmin } from '../middleware/auth';
import {
  getAllClients,
  createClient,
  updateClient,
  deleteClient,
  getClientConversations,
  getConversationMessages,
  getAnalytics,
} from '../services/database';

const router = Router();

// All admin routes require admin authentication
router.use(authenticateAdmin);

/**
 * GET /api/admin/clients
 * List all clients.
 */
router.get('/clients', (_req, res) => {
  const clients = getAllClients();
  res.json({ clients, total: clients.length });
});

/**
 * POST /api/admin/clients
 * Create a new client.
 * Body: { name: string, systemPrompt?: string, model?: string, maxTokens?: number }
 */
router.post('/clients', (req, res) => {
  const { name, systemPrompt, model, maxTokens } = req.body;

  if (!name || typeof name !== 'string') {
    res.status(400).json({ error: 'Client name is required.' });
    return;
  }

  const client = createClient(name, systemPrompt, model, maxTokens);
  res.status(201).json(client);
});

/**
 * PUT /api/admin/clients/:id
 * Update a client.
 */
router.put('/clients/:id', (req, res) => {
  const { name, systemPrompt, model, maxTokens } = req.body;
  const updated = updateClient(req.params.id, {
    name,
    systemPrompt,
    model,
    maxTokens,
  });

  if (!updated) {
    res.status(404).json({ error: 'Client not found.' });
    return;
  }

  res.json({ success: true });
});

/**
 * DELETE /api/admin/clients/:id
 * Delete a client.
 */
router.delete('/clients/:id', (req, res) => {
  if (req.params.id === 'demo') {
    res.status(400).json({ error: 'Cannot delete the demo client.' });
    return;
  }

  const deleted = deleteClient(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Client not found.' });
    return;
  }

  res.json({ success: true });
});

/**
 * GET /api/admin/clients/:id/conversations
 * List conversations for a client.
 */
router.get('/clients/:id/conversations', (req, res) => {
  const limit = parseInt(req.query.limit as string) || 50;
  const offset = parseInt(req.query.offset as string) || 0;

  const conversations = getClientConversations(req.params.id, limit, offset);
  res.json({ conversations, total: conversations.length });
});

/**
 * GET /api/admin/conversations/:id/messages
 * Get messages for a conversation.
 */
router.get('/conversations/:id/messages', (req, res) => {
  const messages = getConversationMessages(req.params.id);
  res.json({ messages, total: messages.length });
});

/**
 * GET /api/admin/clients/:id/analytics
 * Get analytics for a client.
 */
router.get('/clients/:id/analytics', (req, res) => {
  const days = parseInt(req.query.days as string) || 30;
  const analytics = getAnalytics(req.params.id, days);
  res.json(analytics);
});

export default router;
