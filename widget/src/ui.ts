import { WidgetConfig, WidgetElements, Message } from './types';

function esc(str: string): string {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function injectStyles(config: WidgetConfig): void {
  const pos = config.position === 'bottom-left' ? 'left: 20px;' : 'right: 20px;';
  const posWindow = config.position === 'bottom-left' ? 'left: 20px;' : 'right: 20px;';

  const css = `
    .acw-container { position: fixed; bottom: 20px; ${pos} z-index: ${config.zIndex}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .acw-bubble { width: 60px; height: 60px; border-radius: 50%; background: ${config.color}; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 16px rgba(0,0,0,0.2); transition: transform 0.2s, box-shadow 0.2s; }
    .acw-bubble:hover { transform: scale(1.08); box-shadow: 0 6px 24px rgba(0,0,0,0.25); }
    .acw-bubble svg { width: 28px; height: 28px; fill: #fff; }
    .acw-bubble.acw-open svg.acw-icon-chat { display: none; }
    .acw-bubble:not(.acw-open) svg.acw-icon-close { display: none; }
    .acw-window { position: fixed; bottom: 92px; ${posWindow} width: 380px; height: 520px; background: #fff; border-radius: 16px; box-shadow: 0 8px 40px rgba(0,0,0,0.18); display: flex; flex-direction: column; overflow: hidden; opacity: 0; transform: translateY(16px) scale(0.96); pointer-events: none; transition: opacity 0.25s ease, transform 0.25s ease; z-index: ${config.zIndex + 1}; }
    .acw-window.acw-visible { opacity: 1; transform: translateY(0) scale(1); pointer-events: auto; }
    .acw-header { background: ${config.color}; color: #fff; padding: 18px 16px; display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
    .acw-header-avatar { width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; font-size: 20px; flex-shrink: 0; overflow: hidden; }
    .acw-header-avatar img { width: 100%; height: 100%; object-fit: cover; border-radius: 50%; }
    .acw-header-info { flex: 1; }
    .acw-header-title { font-weight: 600; font-size: 16px; line-height: 1.3; }
    .acw-header-subtitle { font-size: 12px; opacity: 0.85; line-height: 1.3; }
    .acw-close-btn { background: none; border: none; color: #fff; cursor: pointer; padding: 4px; display: flex; align-items: center; justify-content: center; border-radius: 6px; transition: background 0.15s; }
    .acw-close-btn:hover { background: rgba(255,255,255,0.15); }
    .acw-close-btn svg { width: 20px; height: 20px; fill: #fff; }
    .acw-messages { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 10px; scroll-behavior: smooth; }
    .acw-msg { max-width: 82%; padding: 10px 14px; border-radius: 14px; font-size: 14px; line-height: 1.5; word-wrap: break-word; animation: acw-fade-in 0.2s ease; }
    .acw-msg-user { align-self: flex-end; background: ${config.color}; color: #fff; border-bottom-right-radius: 4px; }
    .acw-msg-assistant { align-self: flex-start; background: #f1f3f5; color: #1a1a2e; border-bottom-left-radius: 4px; }
    .acw-msg-assistant a { color: ${config.color}; text-decoration: underline; }
    .acw-typing { align-self: flex-start; background: #f1f3f5; border-radius: 14px; border-bottom-left-radius: 4px; padding: 12px 18px; display: none; gap: 5px; }
    .acw-typing.acw-visible { display: flex; }
    .acw-typing-dot { width: 7px; height: 7px; background: #999; border-radius: 50%; animation: acw-bounce 1.2s infinite; }
    .acw-typing-dot:nth-child(2) { animation-delay: 0.15s; }
    .acw-typing-dot:nth-child(3) { animation-delay: 0.3s; }
    .acw-input-area { display: flex; align-items: flex-end; padding: 12px; border-top: 1px solid #eee; gap: 8px; flex-shrink: 0; }
    .acw-input { flex: 1; border: 1px solid #ddd; border-radius: 12px; padding: 10px 14px; font-size: 14px; font-family: inherit; resize: none; outline: none; max-height: 100px; line-height: 1.4; transition: border-color 0.15s; }
    .acw-input:focus { border-color: ${config.color}; }
    .acw-send-btn { background: ${config.color}; border: none; border-radius: 10px; width: 38px; height: 38px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: opacity 0.15s; flex-shrink: 0; }
    .acw-send-btn:disabled { opacity: 0.5; cursor: default; }
    .acw-send-btn svg { width: 18px; height: 18px; fill: #fff; }
    .acw-powered { text-align: center; padding: 6px; font-size: 11px; color: #aaa; flex-shrink: 0; }
    @keyframes acw-fade-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes acw-bounce { 0%,60%,100% { transform: translateY(0); } 30% { transform: translateY(-5px); } }
    @media (max-width: 440px) {
      .acw-window { width: calc(100vw - 20px); ${posWindow.includes('left') ? 'left: 10px;' : 'right: 10px;'} height: calc(100vh - 120px); bottom: 82px; border-radius: 12px; }
    }
  `;

  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
}

export function createElements(config: WidgetConfig): WidgetElements {
  const container = document.createElement('div');
  container.className = 'acw-container';

  // Chat bubble
  const bubble = document.createElement('div');
  bubble.className = 'acw-bubble';
  bubble.setAttribute('aria-label', 'Open chat');
  bubble.innerHTML = `
    <svg class="acw-icon-chat" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.2L4 17.2V4h16v12z"/><path d="M7 9h10v2H7zm0-3h10v2H7zm0 6h7v2H7z"/></svg>
    <svg class="acw-icon-close" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
  `;

  // Chat window
  const win = document.createElement('div');
  win.className = 'acw-window';

  const avatarContent = config.avatar
    ? `<img src="${esc(config.avatar)}" alt="avatar" />`
    : `<svg viewBox="0 0 24 24" fill="rgba(255,255,255,0.8)" width="24" height="24"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 3a3 3 0 110 6 3 3 0 010-6zm0 14.2a7.2 7.2 0 01-6-3.22c.03-1.99 4-3.08 6-3.08s5.97 1.09 6 3.08a7.2 7.2 0 01-6 3.22z"/></svg>`;

  win.innerHTML = `
    <div class="acw-header">
      <div class="acw-header-avatar">${avatarContent}</div>
      <div class="acw-header-info">
        <div class="acw-header-title">${esc(config.title)}</div>
        <div class="acw-header-subtitle">${esc(config.subtitle)}</div>
      </div>
      <button class="acw-close-btn" aria-label="Close chat">
        <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>
    </div>
    <div class="acw-messages"></div>
    <div class="acw-input-area">
      <textarea class="acw-input" placeholder="${esc(config.placeholder)}" rows="1"></textarea>
      <button class="acw-send-btn" aria-label="Send message" disabled>
        <svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
      </button>
    </div>
    <div class="acw-powered">Powered by AI Chat</div>
  `;

  container.appendChild(win);
  container.appendChild(bubble);
  document.body.appendChild(container);

  const messages = win.querySelector('.acw-messages') as HTMLDivElement;

  // Create typing indicator
  const typingIndicator = document.createElement('div');
  typingIndicator.className = 'acw-typing';
  typingIndicator.innerHTML = '<div class="acw-typing-dot"></div><div class="acw-typing-dot"></div><div class="acw-typing-dot"></div>';
  messages.appendChild(typingIndicator);

  return {
    container,
    bubble,
    window: win,
    header: win.querySelector('.acw-header') as HTMLDivElement,
    messages,
    input: win.querySelector('.acw-input') as HTMLTextAreaElement,
    sendBtn: win.querySelector('.acw-send-btn') as HTMLButtonElement,
    closeBtn: win.querySelector('.acw-close-btn') as HTMLButtonElement,
    typingIndicator,
  };
}

export function addMessage(
  elements: WidgetElements,
  message: Message,
  config: WidgetConfig
): void {
  const el = document.createElement('div');
  el.className = `acw-msg acw-msg-${message.role}`;
  el.innerHTML = formatMessage(message.content);
  elements.messages.insertBefore(el, elements.typingIndicator);
  scrollToBottom(elements);
}

export function showTyping(elements: WidgetElements): void {
  elements.typingIndicator.classList.add('acw-visible');
  scrollToBottom(elements);
}

export function hideTyping(elements: WidgetElements): void {
  elements.typingIndicator.classList.remove('acw-visible');
}

export function toggleWindow(elements: WidgetElements, open: boolean): void {
  elements.window.classList.toggle('acw-visible', open);
  elements.bubble.classList.toggle('acw-open', open);
  if (open) {
    setTimeout(() => elements.input.focus(), 300);
  }
}

function scrollToBottom(elements: WidgetElements): void {
  requestAnimationFrame(() => {
    elements.messages.scrollTop = elements.messages.scrollHeight;
  });
}

function formatMessage(text: string): string {
  // Basic markdown-like formatting: bold, italic, links, line breaks
  let result = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\[(.*?)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  // Auto-link bare URLs that aren't already inside an href=""
  result = result.replace(/(^|[^"=])(https?:\/\/[^\s<]+)/g, (_match, prefix, url) => {
    return `${prefix}<a href="${url}" target="_blank" rel="noopener">${url}</a>`;
  });

  return result.replace(/\n/g, '<br>');
}
