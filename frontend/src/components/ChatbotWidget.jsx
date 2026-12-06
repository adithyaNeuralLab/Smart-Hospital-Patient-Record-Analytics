import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Send, X, Bot, Sparkles } from 'lucide-react';
import { sendChatbotMessageApi } from '../services/api';

const SUGGESTED_PROMPTS = [
  'Show my upcoming appointments',
  'Check my prescriptions',
  'What are my latest lab reports?',
  'Check my billing & invoices',
  'Hospital doctors & emergency services',
];

const ChatbotWidget = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: 'Hello! I am the Smart Hospital AI Assistant. Ask me about appointments, prescriptions, lab reports, billing, or hospital services.',
      quickLinks: [],
    },
  ]);

  const sendMessage = async (textToSend) => {
    const clean = String(textToSend || input).trim();
    if (!clean || busy) return;
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setInput('');
    setBusy(true);
    try {
      const res = await sendChatbotMessageApi(clean);
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: res.data?.reply || 'No response received.',
          quickLinks: res.data?.quickLinks || [],
          disclaimer: res.data?.disclaimer,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'bot',
          text: err.response?.data?.message || 'Unable to reach AI Assistant right now.',
          quickLinks: [],
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Medical Assistant"
          className="flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-3 text-xs font-bold text-white shadow-xl shadow-sky-600/30 hover:scale-105 transition"
        >
          <Bot className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">AI Medical Assistant</span>
        </button>
      ) : (
        <section
          aria-label="AI Medical Chatbot"
          className="w-[calc(100vw-2.5rem)] sm:w-96 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
        >
          <div className="flex items-center justify-between bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Smart Hospital AI Assistant
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close AI Medical Assistant"
              className="rounded-lg p-1 hover:bg-white/20"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
            {messages.map((msg, i) => (
              <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-sky-600 text-white rounded-br-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.quickLinks?.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {msg.quickLinks.map((lnk) => (
                      <button
                        key={lnk.path}
                        type="button"
                        onClick={() => {
                          navigate(lnk.path);
                          setOpen(false);
                        }}
                        className="rounded-full border border-sky-500/40 bg-sky-50 dark:bg-sky-950/40 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-100"
                      >
                        {lnk.label} →
                      </button>
                    ))}
                  </div>
                )}
                {msg.disclaimer && <div className="mt-1 text-[10px] text-slate-400">{msg.disclaimer}</div>}
              </div>
            ))}
            {busy && <div className="text-[11px] text-slate-400 italic">Thinking...</div>}
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 px-3 py-2 flex gap-1.5 overflow-x-auto">
            {SUGGESTED_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendMessage(p)}
                className="shrink-0 rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[10px] text-slate-600 dark:text-slate-300 hover:border-sky-500"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="border-t border-slate-200 dark:border-slate-800 p-2.5 flex items-center gap-2"
          >
            <MessageSquare className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about appointments, Rx, labs..."
              aria-label="Ask AI Medical Assistant"
              className="flex-1 bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="rounded-xl bg-sky-600 p-2 text-white hover:bg-sky-500 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
};

export default ChatbotWidget;
