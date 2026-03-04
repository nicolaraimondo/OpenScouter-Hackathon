/**
 * MiniChat — Lightweight Latch Guide chat panel in the extension toolbar.
 *
 * Expandable chat sidebar (300px wide) that lets testers ask questions
 * without leaving the target site. Sends messages to /api/ai via
 * background.js LATCH_GUIDE_CHAT handler.
 *
 * Includes session context (current task, page URL) in each request.
 */

let chatContainer = null;
let messageHistory = [];
let isOpen = false;
let sessionContext = {};

/**
 * Create the mini-chat DOM inside the toolbar's Shadow DOM.
 * @param {ShadowRoot} shadow - The toolbar's shadow root
 * @returns {HTMLElement} The chat toggle button for the toolbar
 */
export function create(shadow) {
  // Chat toggle button (goes in the toolbar bar)
  const toggleBtn = document.createElement('button');
  toggleBtn.className = 'latch-btn latch-chat-toggle';
  toggleBtn.title = 'Ask the Latch Guide';
  toggleBtn.setAttribute('aria-label', 'Open Latch Guide chat');
  toggleBtn.textContent = 'Ask';

  // Chat panel (appended to shadow root)
  chatContainer = document.createElement('div');
  chatContainer.className = 'latch-chat-panel';
  chatContainer.setAttribute('role', 'complementary');
  chatContainer.setAttribute('aria-label', 'Latch Guide chat');
  chatContainer.innerHTML = `
    <div class="latch-chat-header">
      <span class="latch-chat-title">Latch Guide</span>
      <button class="latch-chat-close" aria-label="Close chat">&times;</button>
    </div>
    <div class="latch-chat-messages" role="log" aria-live="polite">
      <div class="latch-chat-msg latch-chat-msg-ai">
        Hi! I'm here to help during your test. Ask me anything about the tasks or if something feels confusing.
      </div>
    </div>
    <div class="latch-chat-input-row">
      <input class="latch-chat-input" type="text" placeholder="Ask a question..." aria-label="Type a message" />
      <button class="latch-chat-send" aria-label="Send message">&#8593;</button>
    </div>
  `;

  shadow.appendChild(chatContainer);

  // Toggle open/close
  toggleBtn.addEventListener('click', () => {
    isOpen = !isOpen;
    chatContainer.classList.toggle('open', isOpen);
    toggleBtn.classList.toggle('active', isOpen);
    if (isOpen) {
      chatContainer.querySelector('.latch-chat-input')?.focus();
    }
  });

  // Close button
  chatContainer.querySelector('.latch-chat-close').addEventListener('click', () => {
    isOpen = false;
    chatContainer.classList.remove('open');
    toggleBtn.classList.remove('active');
  });

  // Send on Enter or button click
  const input = chatContainer.querySelector('.latch-chat-input');
  const sendBtn = chatContainer.querySelector('.latch-chat-send');

  const handleSend = () => {
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    sendMessage(text);
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSend();
  });
  sendBtn.addEventListener('click', handleSend);

  // Initialize message history with system greeting
  messageHistory = [
    {
      role: 'assistant',
      content: 'Hi! I\'m here to help during your test. Ask me anything about the tasks or if something feels confusing.',
    },
  ];

  return toggleBtn;
}

/**
 * Update session context (called when step changes, etc.)
 */
export function updateContext(ctx) {
  sessionContext = { ...sessionContext, ...ctx };
}

/**
 * Send a user message and get AI response.
 */
function sendMessage(text) {
  // Append user message to UI
  appendMessage('user', text);

  // Build context-enriched message
  const contextPrefix = sessionContext.currentTask
    ? `[Context: Testing step ${sessionContext.stepIndex + 1} — "${sessionContext.currentTask}". Page: ${window.location.href}]\n\n`
    : `[Context: Page: ${window.location.href}]\n\n`;

  messageHistory.push({ role: 'user', content: contextPrefix + text });

  // Show typing indicator
  const typingEl = appendMessage('ai', '...');

  chrome.runtime.sendMessage(
    {
      type: 'LATCH_GUIDE_CHAT',
      messages: messageHistory,
    },
    (response) => {
      if (chrome.runtime.lastError || !response?.success) {
        typingEl.textContent = 'Sorry, I couldn\'t get a response. Try again.';
        return;
      }

      const aiContent = response.data?.content || 'I\'m not sure how to help with that.';
      typingEl.textContent = aiContent;
      messageHistory.push({ role: 'assistant', content: aiContent });

      // Scroll to bottom
      const messagesEl = chatContainer?.querySelector('.latch-chat-messages');
      if (messagesEl) messagesEl.scrollTop = messagesEl.scrollHeight;
    }
  );
}

function appendMessage(role, text) {
  const messagesEl = chatContainer?.querySelector('.latch-chat-messages');
  if (!messagesEl) return null;

  const msgEl = document.createElement('div');
  msgEl.className = `latch-chat-msg latch-chat-msg-${role === 'user' ? 'user' : 'ai'}`;
  msgEl.textContent = text;
  messagesEl.appendChild(msgEl);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return msgEl;
}

export function destroy() {
  chatContainer?.remove();
  chatContainer = null;
  messageHistory = [];
  isOpen = false;
  sessionContext = {};
}
