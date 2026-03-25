import { ChatResponse } from './types';

export class ChatAPI {
  private apiUrl: string;
  private apiKey: string;
  private conversationId: string | null = null;

  constructor(apiUrl: string, apiKey: string) {
    this.apiUrl = apiUrl.replace(/\/$/, '');
    this.apiKey = apiKey;
  }

  async sendMessage(message: string): Promise<ChatResponse> {
    const res = await fetch(`${this.apiUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.apiKey,
      },
      body: JSON.stringify({
        message,
        conversationId: this.conversationId,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }

    const data: ChatResponse = await res.json();
    this.conversationId = data.conversationId;
    return data;
  }

  getConversationId(): string | null {
    return this.conversationId;
  }

  resetConversation(): void {
    this.conversationId = null;
  }
}
