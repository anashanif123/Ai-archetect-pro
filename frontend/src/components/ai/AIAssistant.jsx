import React, { useState, useRef, useEffect } from 'react';
import useCanvasStore from '../../store/canvasStore';
import useUIStore from '../../store/uiStore';
import { chatWithAssistant } from '../../hooks/useAPI';
import { X, Send, Loader2, Bot, User } from 'lucide-react';
import toast from 'react-hot-toast';

/**
 * AIAssistant — Chat interface for architect Q&A
 */
export default function AIAssistant() {
  const { showAIAssistant, setPanel } = useUIStore();
  const store = useCanvasStore();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: '🏠 Assalam o Alaikum! I am your AI Architect Assistant. Ask me anything about your house design, construction, materials, or costs. I can answer in English or Urdu!',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (showAIAssistant) inputRef.current?.focus();
  }, [showAIAssistant]);

  if (!showAIAssistant) return null;

  const handleSend = async () => {
    const question = input.trim();
    if (!question || loading) return;

    const layout = store.getLayoutJSON();
    setMessages((prev) => [...prev, { role: 'user', content: question }]);
    setInput('');
    setLoading(true);

    try {
      const result = await chatWithAssistant(question, layout);
      if (result.success) {
        setMessages((prev) => [...prev, { role: 'assistant', content: result.answer }]);
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, I could not process your question. Please make sure the backend is running.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickQuestions = [
    'How can I improve ventilation?',
    'Is the room layout efficient?',
    'What is the estimated construction cost?',
    'Vastu tips for this design?',
    'مجھے کچن بڑا چاہیے',
  ];

  return (
    <div className="fixed right-0 top-14 bottom-0 w-96 z-40 glass-panel border-l border-dark-border flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-dark-border">
        <div className="flex items-center gap-2">
          <Bot className="text-primary-400" size={20} />
          <h3 className="text-sm font-semibold text-dark-text">AI Architect Assistant</h3>
        </div>
        <button onClick={() => setPanel('showAIAssistant', false)} className="text-dark-muted hover:text-dark-text">
          <X size={18} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-full bg-primary-600/20 flex items-center justify-center shrink-0 mt-0.5">
                <Bot size={14} className="text-primary-400" />
              </div>
            )}
            <div
              className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${
                msg.role === 'user'
                  ? 'bg-primary-600 text-white rounded-br-sm'
                  : 'bg-dark-bg border border-dark-border text-dark-text rounded-bl-sm'
              }`}
            >
              {msg.content}
            </div>
            {msg.role === 'user' && (
              <div className="w-7 h-7 rounded-full bg-dark-border flex items-center justify-center shrink-0 mt-0.5">
                <User size={14} className="text-dark-muted" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-2">
            <div className="w-7 h-7 rounded-full bg-primary-600/20 flex items-center justify-center shrink-0">
              <Bot size={14} className="text-primary-400" />
            </div>
            <div className="bg-dark-bg border border-dark-border rounded-xl px-3 py-2 rounded-bl-sm">
              <Loader2 size={16} className="animate-spin text-primary-400" />
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Quick Questions */}
      {messages.length <= 2 && (
        <div className="px-4 pb-2">
          <div className="text-[10px] text-dark-muted mb-1.5">Quick questions:</div>
          <div className="flex flex-wrap gap-1">
            {quickQuestions.map((q, i) => (
              <button
                key={i}
                className="text-[10px] px-2 py-1 rounded-full border border-dark-border text-dark-muted hover:text-primary-400 hover:border-primary-500 transition-colors"
                onClick={() => {
                  setInput(q);
                  inputRef.current?.focus();
                }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="p-3 border-t border-dark-border">
        <div className="flex gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your design..."
            className="input-field resize-none h-10 text-sm"
            rows={1}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="btn-primary px-3 shrink-0"
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
