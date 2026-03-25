export interface WidgetConfig {
  apiKey: string;
  apiUrl: string;
  color: string;
  position: 'bottom-right' | 'bottom-left';
  welcomeMessage: string;
  title: string;
  subtitle: string;
  avatar: string;
  placeholder: string;
  zIndex: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface ChatResponse {
  message: string;
  conversationId: string;
}

export interface WidgetElements {
  container: HTMLDivElement;
  bubble: HTMLDivElement;
  window: HTMLDivElement;
  header: HTMLDivElement;
  messages: HTMLDivElement;
  input: HTMLTextAreaElement;
  sendBtn: HTMLButtonElement;
  closeBtn: HTMLButtonElement;
  typingIndicator: HTMLDivElement;
}
