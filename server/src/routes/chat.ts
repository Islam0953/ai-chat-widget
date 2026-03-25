import { Router } from 'express';
import { authenticateApiKey, AuthenticatedRequest } from '../middleware/auth';
import {
  getOrCreateConversation,
  addMessageToConversation,
  logAnalytics,
} from '../services/database';
import { generateChatResponse } from '../services/openai';

const router = Router();

/**
 * POST /api/chat
 * Send a message and get an AI response.
 *
 * Headers: X-API-Key: <api_key>
 * Body: { message: string, conversationId?: string }
 * Response: { message: string, conversationId: string }
 */
router.post('/', authenticateApiKey, async (req: AuthenticatedRequest, res) => {
  try {
    const { message, conversationId: incomingConversationId } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }

    if (message.length > 2000) {
      res.status(400).json({ error: 'Message too long. Maximum 2000 characters.' });
      return;
    }

    const clientId = req.clientId!;
    const config = req.clientConfig!;

    // Get or create conversation
    const conversationId = getOrCreateConversation(
      incomingConversationId || null,
      clientId
    );

    // Save user message
    addMessageToConversation(conversationId, 'user', message.trim());

    // Log analytics
    logAnalytics(clientId, 'message_sent', {
      conversationId,
      messageLength: message.length,
    });

    // Generate AI response
    const aiResponse = await generateChatResponse({
      conversationId,
      userMessage: message.trim(),
      clientId,
      systemPrompt: config.systemPrompt,
      model: config.model,
      maxTokens: config.maxTokens,
    });

    // Save assistant message
    addMessageToConversation(conversationId, 'assistant', aiResponse);

    // Log analytics
    logAnalytics(clientId, 'response_generated', {
      conversationId,
      responseLength: aiResponse.length,
    });

    res.json({
      message: aiResponse,
      conversationId,
    });
  } catch (error: any) {
    console.error('Chat error:', error);
    res.status(500).json({
      error: 'Failed to generate response. Please try again.',
    });
  }
});

export default router;
