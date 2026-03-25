import OpenAI from 'openai';
import { buildKnowledgeContext } from './knowledge';
import { getConversationMessages } from './database';

let openaiClient: OpenAI | null = null;

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(
        'OPENAI_API_KEY is not set. Add it to your .env file.'
      );
    }
    openaiClient = new OpenAI({ apiKey });
  }
  return openaiClient;
}

export interface ChatCompletionOptions {
  conversationId: string;
  userMessage: string;
  clientId: string;
  systemPrompt: string;
  model: string;
  maxTokens: number;
}

export async function generateChatResponse(
  options: ChatCompletionOptions
): Promise<string> {
  const {
    conversationId,
    userMessage,
    clientId,
    systemPrompt,
    model,
    maxTokens,
  } = options;

  const openai = getOpenAI();

  // Build knowledge context from the knowledge base (RAG)
  const knowledgeContext = buildKnowledgeContext(clientId, userMessage);

  // Build full system prompt
  let fullSystemPrompt = systemPrompt;
  if (knowledgeContext) {
    fullSystemPrompt += '\n\n' + knowledgeContext;
  }

  // Get conversation history (last 20 messages for context window)
  const history = getConversationMessages(conversationId);
  const recentHistory = history.slice(-20);

  // Build messages array
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: fullSystemPrompt },
  ];

  for (const msg of recentHistory) {
    if (msg.role === 'user' || msg.role === 'assistant') {
      messages.push({
        role: msg.role,
        content: msg.content,
      });
    }
  }

  // Add current user message
  messages.push({ role: 'user', content: userMessage });

  try {
    const response = await openai.chat.completions.create({
      model,
      messages,
      max_tokens: maxTokens,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    return content;
  } catch (error: any) {
    console.error('OpenAI API error:', error.message);

    // Return a graceful fallback for common errors
    if (error.code === 'insufficient_quota') {
      return "I'm temporarily unavailable due to high demand. Please try again in a moment or contact support directly.";
    }

    if (error.code === 'model_not_found') {
      return "I'm experiencing a configuration issue. Please contact support.";
    }

    throw error;
  }
}
