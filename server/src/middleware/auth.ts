import { Request, Response, NextFunction } from 'express';
import { getClientByApiKey } from '../services/database';

export interface AuthenticatedRequest extends Request {
  clientId?: string;
  clientConfig?: {
    id: string;
    name: string;
    apiKey: string;
    systemPrompt: string;
    model: string;
    maxTokens: number;
    createdAt: string;
  };
}

/**
 * Validates the X-API-Key header against registered client API keys.
 * For the demo key, allows access without a database record.
 */
export function authenticateApiKey(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const apiKey = req.headers['x-api-key'] as string;

  if (!apiKey) {
    res.status(401).json({ error: 'Missing API key. Include X-API-Key header.' });
    return;
  }

  // Allow demo key for testing
  const demoKey = process.env.DEMO_API_KEY || 'demo_key';
  if (apiKey === demoKey) {
    req.clientId = 'demo';
    req.clientConfig = {
      id: 'demo',
      name: 'Demo Client',
      apiKey: demoKey,
      systemPrompt:
        'You are a helpful AI customer support assistant. Be concise, friendly, and professional. If you do not know the answer, say so honestly.',
      model: 'gpt-4o-mini',
      maxTokens: 500,
      createdAt: new Date().toISOString(),
    };
    next();
    return;
  }

  const client = getClientByApiKey(apiKey);
  if (!client) {
    res.status(403).json({ error: 'Invalid API key.' });
    return;
  }

  req.clientId = client.id;
  req.clientConfig = client;
  next();
}

/**
 * Validates the admin secret for dashboard/management endpoints.
 */
export function authenticateAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  const adminSecret = process.env.ADMIN_SECRET || 'admin_secret_change_me';

  if (!authHeader || authHeader !== `Bearer ${adminSecret}`) {
    res.status(401).json({ error: 'Unauthorized. Provide valid admin credentials.' });
    return;
  }

  next();
}
