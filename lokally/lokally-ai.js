/* ─────────────────────────────────────────────────────────────────────────────
   lokally-ai.js  —  Floating AI Assistant Widget
   Drop <script src="lokally-ai.js"></script> in any HTML page
   and the chat bubble appears automatically.
───────────────────────────────────────────────────────────────────────────── */

(function () {
  // ── Inject styles ──────────────────────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
    #lok-fab {
      position: fixed; bottom: 2rem; right: 2rem; z-index: 1000;
      width: 58px; height: 58px; border-radius: 50%;
      background: linear-gradient(135deg, #7B5CF5, #06FFA5);
      border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      font-size: 1.5rem;
      box-shadow: 0 4px 24px rgba(123,92,245,.5), 0 0 0 0 rgba(123,92,245,.4);
      animation: lokPulse 2.5s infinite;
      transition: transform .2s;
    }
    #lok-fab:hover { transform: scale(1.1); }
    @keyframes lokPulse {
      0%  { box-shadow: 0 4px 24px rgba(123,92,245,.5), 0 0 0 0 rgba(123,92,245,.4); }
      70% { box-shadow: 0 4px 24px rgba(123,92,245,.5), 0 0 0 14px rgba(123,92,245,0); }
      100%{ box-shadow: 0 4px 24px rgba(123,92,245,.5), 0 0 0 0 rgba(123,92,245,0); }
    }
    #lok-badge {
      position: absolute; top: -4px; right: -4px;
      background: #FF6B9D; color: white; border-radius: 50%;
      width: 20px; height: 20px; font-size: .65rem; font-weight: 800;
      display: flex; align-items: center; justify-content: center;
      border: 2px solid #050510; font-family: sans-serif;
    }
    #lok-panel {
      position: fixed; bottom: 6rem; right: 2rem; z-index: 1001;
      width: 360px; max-height: 540px;
      background: rgba(10,10,31,0.97);
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 22px;
      box-shadow: 0 32px 80px rgba(0,0,0,.6), 0 0 40px rgba(123,92,245,.15);
      display: flex; flex-direction: column;
      font-family: 'Plus Jakarta Sans', 'DM Sans', sans-serif;
      transform: translateY(20px) scale(.95); opacity: 0;
      pointer-events: none;
      transition: all .25s cubic-bezier(.34,1.56,.64,1);
      overflow: hidden;
    }
    #lok-panel.open {
      transform: translateY(0) scale(1); opacity: 1; pointer-events: all;
    }
    #lok-header {
      padding: 1rem 1.25rem;
      background: linear-gradient(135deg, rgba(123,92,245,.25), rgba(6,255,165,.1));
      border-bottom: 1px solid rgba(255,255,255,.08);
      display: flex; align-items: center; gap: .75rem;
    }
    #lok-avatar {
      width: 38px; height: 38px; border-radius: 50%;
      background: linear-gradient(135deg,#7B5CF5,#06FFA5);
      display: flex; align-items: center; justify-content: center;
      font-size: 1.1rem; flex-shrink: 0;
    }
    #lok-header-text h4 { margin:0; font-size:.9rem; font-weight:700; color:#F0EFFF; }
    #lok-header-text p  { margin:0; font-size:.72rem; color:rgba(240,239,255,.5); }
    #lok-online-dot { width:7px; height:7px; background:#06FFA5; border-radius:50%; display:inline-block; margin-right:.3rem; animation: lokPulse 2s infinite; }
    #lok-close {
      margin-left:auto; background:none; border:none; cursor:pointer;
      color:rgba(240,239,255,.4); font-size:1.2rem; transition:color .2s; padding:.25rem;
    }
    #lok-close:hover { color:#F0EFFF; }
    #lok-messages {
      flex:1; overflow-y:auto; padding:1rem; display:flex; flex-direction:column; gap:.75rem;
      scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.1) transparent;
    }
    #lok-messages::-webkit-scrollbar { width: 4px; }
    #lok-messages::-webkit-scrollbar-track { background: transparent; }
    #lok-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,.1); border-radius: 4px; }
    .lok-msg {
      max-width: 85%; padding: .65rem .9rem;
      border-radius: 14px; font-size: .85rem; line-height: 1.55;
      animation: lokMsgIn .2s ease;
    }
    @keyframes lokMsgIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
    .lok-msg.bot {
      background: rgba(255,255,255,.07);
      border: 1px solid rgba(255,255,255,.08);
      color: rgba(240,239,255,.9);
      border-radius: 4px 14px 14px 14px;
    }
    .lok-msg.user {
      background: linear-gradient(135deg,#7B5CF5,#9B6DFF);
      color: white; margin-left:auto;
      border-radius: 14px 14px 4px 14px;
    }
    .lok-typing {
      display: flex; gap: .35rem; padding: .65rem .9rem;
      background: rgba(255,255,255,.07); border-radius: 4px 14px 14px 14px;
      width: fit-content;
    }
    .lok-typing span {
      width: 7px; height: 7px; background: rgba(240,239,255,.4);
      border-radius: 50%; animation: lokDot 1.2s infinite;
    }
    .lok-typing span:nth-child(2) { animation-delay: .2s; }
    .lok-typing span:nth-child(3) { animation-delay: .4s; }
    @keyframes lokDot { 0%,80%,100%{transform:scale(.8);opacity:.4} 40%{transform:scale(1.1);opacity:1} }
    #lok-suggestions {
      padding: .5rem 1rem; display:flex; gap:.5rem; flex-wrap:wrap;
      border-top: 1px solid rgba(255,255,255,.06);
    }
    .lok-chip {
      background: rgba(123,92,245,.15); border: 1px solid rgba(123,92,245,.3);
      color: #A78BFA; border-radius: 100px; padding: .3rem .75rem;
      font-size: .75rem; cursor: pointer; transition: all .2s; font-weight: 600;
      white-space: nowrap;
    }
    .lok-chip:hover { background: rgba(123,92,245,.3); }
    #lok-input-row {
      padding: .75rem 1rem;
      border-top: 1px solid rgba(255,255,255,.08);
      display: flex; gap: .5rem; align-items: center;
    }
    #lok-input {
      flex:1; background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.1);
      border-radius: 12px; padding: .6rem .9rem; color: #F0EFFF;
      font-family: inherit; font-size: .85rem; outline: none; transition: border .2s;
    }
    #lok-input:focus { border-color: rgba(123,92,245,.6); }
    #lok-input::placeholder { color: rgba(240,239,255,.3); }
    #lok-send {
      width: 36px; height: 36px; border-radius: 10px;
      background: linear-gradient(135deg,#7B5CF5,#9B6DFF);
      border: none; cursor: pointer; display:flex; align-items:center; justify-content:center;
      font-size: 1rem; transition: all .2s; flex-shrink:0;
    }
    #lok-send:hover { transform:scale(1.08); box-shadow:0 4px 14px rgba(123,92,245,.4); }
    #lok-send:disabled { opacity:.4; cursor:not-allowed; transform:none; }
    @media(max-width:480px){
      #lok-panel{width:calc(100vw - 2rem);right:1rem;bottom:5.5rem;}
    }
  `;
  document.head.appendChild(style);

  // ── Inject HTML ────────────────────────────────────────────────────────────
  const wrapper = document.createElement('div');
  wrapper.innerHTML = `
    <button id="lok-fab" aria-label="Open Lokally Assistant">
      🤖
      <div id="lok-badge">1</div>
    </button>
    <div id="lok-panel" role="dialog" aria-label="Lokally AI Assistant">
      <div id="lok-header">
        <div id="lok-avatar">🤖</div>
        <div id="lok-header-text">
          <h4>Lokally Assistant</h4>
          <p><span id="lok-online-dot"></span>Online · Replies instantly</p>
        </div>
        <button id="lok-close" aria-label="Close chat">✕</button>
      </div>
      <div id="lok-messages"></div>
      <div id="lok-suggestions">
        <span class="lok-chip" data-msg="Find a salon near me">✂️ Find salon</span>
        <span class="lok-chip" data-msg="I need a plumber today">🔧 Plumber</span>
        <span class="lok-chip" data-msg="AC repair service">❄️ AC repair</span>
        <span class="lok-chip" data-msg="How do I book?">📅 How to book</span>
      </div>
      <div id="lok-input-row">
        <input id="lok-input" placeholder="Ask me anything about services..." maxlength="300"/>
        <button id="lok-send">➤</button>
      </div>
    </div>
  `;
  document.body.appendChild(wrapper);

  // ── State ──────────────────────────────────────────────────────────────────
  let isOpen    = false;
  let isTyping  = false;
  let history   = []; // {role, content}
  let greeted   = false;

  const panel    = document.getElementById('lok-panel');
  const fab      = document.getElementById('lok-fab');
  const badge    = document.getElementById('lok-badge');
  const msgs     = document.getElementById('lok-messages');
  const input    = document.getElementById('lok-input');
  const sendBtn  = document.getElementById('lok-send');

  // ── Toggle open/close ──────────────────────────────────────────────────────
  fab.addEventListener('click', () => {
    isOpen = !isOpen;
    panel.classList.toggle('open', isOpen);
    fab.style.animation = isOpen ? 'none' : '';
    badge.style.display = 'none';
    if (isOpen && !greeted) {
      greeted = true;
      setTimeout(() => addBotMsg(getGreeting()), 400);
    }
    if (isOpen) setTimeout(() => input.focus(), 300);
  });

  document.getElementById('lok-close').addEventListener('click', () => {
    isOpen = false; panel.classList.remove('open');
    fab.style.animation = '';
  });

  // ── Greet message ──────────────────────────────────────────────────────────
  function getGreeting() {
    const hour = new Date().getHours();
    const time = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    return `${time}! 👋 I'm your **Lokally Assistant**. I can help you find the best shops, services, and answer any questions. What are you looking for today?`;
  }

  // ── Add messages ───────────────────────────────────────────────────────────
  function addBotMsg(text) {
    const div = document.createElement('div');
    div.className = 'lok-msg bot';
    div.innerHTML = formatText(text);
    msgs.appendChild(div);
    scrollDown();
  }

  function addUserMsg(text) {
    const div = document.createElement('div');
    div.className = 'lok-msg user';
    div.textContent = text;
    msgs.appendChild(div);
    scrollDown();
  }

  function showTyping() {
    const div = document.createElement('div');
    div.className = 'lok-typing'; div.id = 'lok-typing-indicator';
    div.innerHTML = '<span></span><span></span><span></span>';
    msgs.appendChild(div); scrollDown();
  }

  function hideTyping() {
    const el = document.getElementById('lok-typing-indicator');
    if (el) el.remove();
  }

  function scrollDown() {
    setTimeout(() => { msgs.scrollTop = msgs.scrollHeight; }, 50);
  }

  // Basic markdown formatting
  function formatText(text) {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br/>');
  }

  // ── Send message ───────────────────────────────────────────────────────────
  async function sendMessage(text) {
    if (!text.trim() || isTyping) return;
    isTyping = true;
    input.value = '';
    sendBtn.disabled = true;

    addUserMsg(text);
    history.push({ role: 'user', content: text });

    showTyping();

    try {
      const res  = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: history.slice(-6) })
      });
      const data = await res.json();
      hideTyping();

      const reply = data.reply || "Sorry, I couldn't understand that. Try asking differently!";
      addBotMsg(reply);
      history.push({ role: 'assistant', content: reply });

    } catch {
      hideTyping();
      addBotMsg("Oops! Something went wrong. Please try again in a moment. 😅");
    }

    isTyping = false;
    sendBtn.disabled = false;
    input.focus();
  }

  // ── Event listeners ────────────────────────────────────────────────────────
  sendBtn.addEventListener('click', () => sendMessage(input.value));
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input.value); } });

  // Quick chip suggestions
  document.querySelectorAll('.lok-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      if (!greeted) { greeted = true; addBotMsg(getGreeting()); }
      setTimeout(() => sendMessage(chip.dataset.msg), greeted ? 0 : 600);
    });
  });

  // Show badge after 3 seconds if chat not opened
  setTimeout(() => {
    if (!isOpen) badge.style.display = 'flex';
  }, 3000);

})();
