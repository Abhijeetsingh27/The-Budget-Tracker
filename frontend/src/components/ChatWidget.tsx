import { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import { api } from '../api/client';

interface Message {
  id: string;
  role: 'user' | 'bot';
  text: string;
  time: Date;
}

const QUICK_REPLIES = [
  'dining 100',
  'uber 60',
  'salary 75000',
  'groceries 500',
  'summary',
  'help',
];

function formatTime(d: Date) {
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

// Convert *bold* markdown in bot replies to <strong>
function renderBotText(text: string) {
  const parts = text.split(/(\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('*') && part.endsWith('*')) {
      return <strong key={i}>{part.slice(1, -1)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

interface Props {
  onTransactionLogged?: () => void;
}

export default function ChatWidget({ onTransactionLogged }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'bot',
      text: '👋 Hi! I\'m your budget bot.\n\nSend me messages like:\n• "dining 100"\n• "spent 350 on groceries"\n• "salary 75000"\n\nType "help" for all commands.',
      time: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: text.trim(),
      time: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.chat.send(text.trim());
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'bot',
        text: res.reply || 'Something went wrong, please try again.',
        time: new Date(),
      };
      setMessages((prev) => [...prev, botMsg]);

      // If the bot logged a transaction (detected by "Logged" in reply), refresh parent
      if (res.reply?.includes('Logged') || res.reply?.includes('Updated')) {
        onTransactionLogged?.();
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'bot',
          text: '⚠️ Failed to reach the backend. Make sure the backend server is running on port 3001.',
          time: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  return (
    <div className="chat-container fade-up">
      <div className="chat-header">
        <div className="chat-avatar">💬</div>
        <div>
          <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>Budget Bot</div>
          <div style={{ fontSize: '0.75rem', color: '#10b981' }}>● Online — Dev Mode</div>
        </div>
      </div>

      <div className="quick-replies">
        {QUICK_REPLIES.map((qr) => (
          <button
            key={qr}
            className="quick-reply-btn"
            onClick={() => sendMessage(qr)}
            disabled={loading}
          >
            {qr}
          </button>
        ))}
      </div>

      <div className="chat-messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`message ${msg.role}`}>
            <div className="message-bubble">
              {msg.role === 'bot' ? renderBotText(msg.text) : msg.text}
            </div>
            <div className="message-time">{formatTime(msg.time)}</div>
          </div>
        ))}
        {loading && (
          <div className="message bot">
            <div className="message-bubble" style={{ color: 'var(--color-text-dim)' }}>
              <span style={{ animation: 'pulse-glow 1s infinite' }}>Thinking…</span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-area">
        <input
          ref={inputRef}
          id="chat-input"
          className="chat-input"
          placeholder="Type a message… e.g. dining 200"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
          autoComplete="off"
        />
        <button
          id="chat-send-btn"
          className="chat-send-btn"
          onClick={() => sendMessage(input)}
          disabled={loading || !input.trim()}
          title="Send"
        >
          <Send size={18} color="white" />
        </button>
      </div>
    </div>
  );
}
