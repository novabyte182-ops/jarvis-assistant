import { useState, useRef, useEffect } from 'react';
import { marked } from 'marked';
import { apiCall } from '../lib/api';
import type { ChatMessage } from '../lib/types';

export default function Chat() {
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'jarvis'; content: string }>>([
    {
      role: 'jarvis',
      content: `Assalamu Alaikum! I'm **JARVIS**, your AI study assistant. I can help you with:\n\n- **Study topics & exam prep**\n- **Assignment planning**\n- **Concept explanations**\n- **Time management**\n\nHow can I assist you today?`,
    },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, typing]);

  const sendMessage = async () => {
    const msg = input.trim();
    if (!msg) return;
    setInput('');

    setMessages((prev) => [...prev, { role: 'user', content: msg }]);
    setTyping(true);

    try {
      const data = await apiCall('/chat', 'POST', { message: msg, history });
      setTyping(false);
      if (data.response) {
        setMessages((prev) => [...prev, { role: 'jarvis', content: data.response }]);
        setHistory((prev) => [
          ...prev,
          { role: 'user' as const, content: msg },
          { role: 'model' as const, content: data.response },
        ].slice(-20));
      }
    } catch {
      setTyping(false);
      setMessages((prev) => [...prev, { role: 'jarvis', content: "I'm sorry, I'm having trouble connecting right now." }]);
    }
  };

  const suggestions = [
    'Help me create a study plan for my exams',
    'Explain the concept of Object Oriented Programming',
    'Give me tips for time management during exam season',
  ];

  return (
    <section className="tab-panel active">
      <header className="tab-header">
        <h1>Chat with JARVIS</h1>
      </header>
      <div className="chat-container">
        <div className="chat-messages">
          {messages.map((msg, i) => (
            <div key={i} className={`chat-bubble ${msg.role}`}>
              <div className="bubble-avatar">{msg.role === 'user' ? 'U' : 'J'}</div>
              <div className="bubble-content">
                <p dangerouslySetInnerHTML={{ __html: msg.role === 'jarvis' ? marked.parse(msg.content) as string : msg.content }} />
              </div>
            </div>
          ))}
          {typing && (
            <div className="typing-indicator">
              <span></span><span></span><span></span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-suggestions">
          {suggestions.map((s) => (
            <button key={s} className="suggestion-chip" onClick={() => { setInput(s); }}>{s.slice(0, 30)}...</button>
          ))}
        </div>

        <div className="chat-input-area">
          <div className="input-row">
            <input
              type="text"
              className="chat-input"
              placeholder="Ask JARVIS anything..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') sendMessage(); }}
            />
            <button className="btn-send" onClick={sendMessage}>
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" /></svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
