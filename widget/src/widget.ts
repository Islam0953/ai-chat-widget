import { WidgetConfig, Message, WidgetElements } from './types';
import { ChatAPI } from './api';
import { injectStyles, createElements, addMessage, showTyping, hideTyping, toggleWindow } from './ui';

class AIChatWidget {
  private config: WidgetConfig;
  private api: ChatAPI;
  private elements!: WidgetElements;
  private isOpen = false;
  private isSending = false;
  private messages: Message[] = [];

  constructor(config: Partial<WidgetConfig> & { apiKey: string }) {
    this.config = {
      apiKey: config.apiKey,
      apiUrl: config.apiUrl || window.location.origin,
      color: config.color || '#4F46E5',
      position: config.position || 'bottom-right',
      welcomeMessage: config.welcomeMessage || 'Hi! How can I help you today?',
      title: config.title || 'Chat Support',
      subtitle: config.subtitle || 'We typically reply within minutes',
      avatar: config.avatar || '',
      placeholder: config.placeholder || 'Type your message...',
      zIndex: config.zIndex || 9999,
    };

    this.api = new ChatAPI(this.config.apiUrl, this.config.apiKey);
    this.init();
  }

  private init(): void {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.mount());
    } else {
      this.mount();
    }
  }

  private mount(): void {
    injectStyles(this.config);
    this.elements = createElements(this.config);
    this.bindEvents();
    this.addWelcomeMessage();
  }

  private bindEvents(): void {
    this.elements.bubble.addEventListener('click', () => this.toggle());
    this.elements.closeBtn.addEventListener('click', () => this.toggle());
    this.elements.sendBtn.addEventListener('click', () => this.send());

    this.elements.input.addEventListener('input', () => {
      this.elements.sendBtn.disabled = !this.elements.input.value.trim();
      this.autoResize();
    });

    this.elements.input.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.send();
      }
    });
  }

  private autoResize(): void {
    const input = this.elements.input;
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 100) + 'px';
  }

  private toggle(): void {
    this.isOpen = !this.isOpen;
    toggleWindow(this.elements, this.isOpen);
  }

  private addWelcomeMessage(): void {
    if (this.config.welcomeMessage) {
      const msg: Message = {
        id: this.genId(),
        role: 'assistant',
        content: this.config.welcomeMessage,
        timestamp: Date.now(),
      };
      this.messages.push(msg);
      addMessage(this.elements, msg, this.config);
    }
  }

  private async send(): Promise<void> {
    const text = this.elements.input.value.trim();
    if (!text || this.isSending) return;

    // Add user message
    const userMsg: Message = {
      id: this.genId(),
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    this.messages.push(userMsg);
    addMessage(this.elements, userMsg, this.config);

    // Clear input
    this.elements.input.value = '';
    this.elements.input.style.height = 'auto';
    this.elements.sendBtn.disabled = true;
    this.isSending = true;

    showTyping(this.elements);

    try {
      const res = await this.api.sendMessage(text);
      hideTyping(this.elements);

      const botMsg: Message = {
        id: this.genId(),
        role: 'assistant',
        content: res.message,
        timestamp: Date.now(),
      };
      this.messages.push(botMsg);
      addMessage(this.elements, botMsg, this.config);
    } catch (err: any) {
      hideTyping(this.elements);
      const errorMsg: Message = {
        id: this.genId(),
        role: 'assistant',
        content: 'Sorry, something went wrong. Please try again.',
        timestamp: Date.now(),
      };
      this.messages.push(errorMsg);
      addMessage(this.elements, errorMsg, this.config);
    }

    this.isSending = false;
  }

  private genId(): string {
    return Math.random().toString(36).slice(2, 10);
  }

  destroy(): void {
    this.elements.container.remove();
  }
}

// Auto-initialize from script tag attributes
(function () {
  const script = document.currentScript as HTMLScriptElement | null;
  if (!script) return;

  const apiKey = script.getAttribute('data-api-key');
  if (!apiKey) {
    console.error('[AI Chat Widget] Missing data-api-key attribute');
    return;
  }

  const src = script.getAttribute('src') || '';
  let apiUrl = script.getAttribute('data-api-url') || '';
  if (!apiUrl && src) {
    try {
      const u = new URL(src);
      apiUrl = u.origin;
    } catch {
      apiUrl = '';
    }
  }

  (window as any).__aiChatWidget = new AIChatWidget({
    apiKey,
    apiUrl,
    color: script.getAttribute('data-color') || undefined,
    position: (script.getAttribute('data-position') as any) || undefined,
    welcomeMessage: script.getAttribute('data-welcome') || undefined,
    title: script.getAttribute('data-title') || undefined,
    subtitle: script.getAttribute('data-subtitle') || undefined,
    avatar: script.getAttribute('data-avatar') || undefined,
    placeholder: script.getAttribute('data-placeholder') || undefined,
  });
})();

// Export for manual initialization
(window as any).AIChatWidget = AIChatWidget;
