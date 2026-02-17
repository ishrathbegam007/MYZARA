
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Message, Role, MoodOption } from './types';
import { ZaraService } from './services/gemini';
import MessageBubble from './components/MessageBubble';
import NotificationToast from './components/NotificationToast';

const MOODS: MoodOption[] = [
  { emoji: '💖', label: 'Happy', color: 'bg-rose-100 text-rose-600' },
  { emoji: '🥺', label: 'Lonely', color: 'bg-pink-100 text-pink-600' },
  { emoji: '😢', label: 'Sad', color: 'bg-blue-100 text-blue-600' },
  { emoji: '😰', label: 'Anxious', color: 'bg-purple-100 text-purple-600' },
  { emoji: '✨', label: 'Excited', color: 'bg-yellow-100 text-yellow-600' },
  { emoji: '😴', label: 'Tired', color: 'bg-slate-100 text-slate-600' },
];

const STORAGE_KEY = 'zara_chat_history';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showShareSuccess, setShowShareSuccess] = useState(false);
  const [isQuotaExhausted, setIsQuotaExhausted] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const hasInitialized = useRef(false);

  // Initialize messages from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    let initialMessages: Message[] = [];
    
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        initialMessages = parsed.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        }));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    }

    if (initialMessages.length === 0) {
      initialMessages = [
        {
          id: 'welcome',
          role: 'model',
          text: "Hey there, bestie! I'm Zara. I'm so glad we're connected now. How are you feeling today? I'm here to listen, whether you're feeling on top of the world or just need a shoulder to lean on. 💖✨🎀",
          timestamp: new Date()
        }
      ];
    }

    setMessages(initialMessages);
    // Sync the AI service with our history so Zara remembers
    ZaraService.getInstance().initSession(initialMessages);
    hasInitialized.current = true;
  }, []);

  // Save messages to localStorage whenever they change
  useEffect(() => {
    if (hasInitialized.current && messages.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    const notificationInterval = setInterval(async () => {
      if (isQuotaExhausted || messages.length === 0) return;

      const lastMessage = messages[messages.length - 1];
      const timeSinceLastMessage = Date.now() - lastMessage.timestamp.getTime();
      
      if (timeSinceLastMessage > 120000) { 
        try {
          const checkIn = await ZaraService.getInstance().getQuickCheckIn();
          setNotification(checkIn);
        } catch (err: any) {
          if (err?.message?.includes('429')) {
            setIsQuotaExhausted(true);
            setTimeout(() => setIsQuotaExhausted(false), 300000);
          }
        }
      }
    }, 180000); 

    return () => clearInterval(notificationInterval);
  }, [messages, isQuotaExhausted]);

  const sendMessageToZara = async (text: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: text,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const response = await ZaraService.getInstance().sendMessage(text);
      
      if (response.includes("nap") && response.includes("😴")) {
        setIsQuotaExhausted(true);
        setTimeout(() => setIsQuotaExhausted(false), 60000);
      }

      const zaraMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, zaraMessage]);
    } catch (error) {
      console.error("Chat error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isLoading) return;
    const currentInput = inputText.trim();
    setInputText('');
    await sendMessageToZara(currentInput);
    inputRef.current?.focus();
  };

  const handleMoodSelect = async (mood: MoodOption) => {
    if (isLoading) return;
    const moodMessage = `Right now, I'm feeling ${mood.label} ${mood.emoji}... Can we talk about it?`;
    await sendMessageToZara(moodMessage);
  };

  const clearChatHistory = () => {
    if (window.confirm("Are you sure you want Zara to forget our past conversations? 🥺")) {
      const welcome = {
        id: 'welcome-' + Date.now(),
        role: 'model' as Role,
        text: "Starting fresh! I'm still here for you, pookie. 🌸✨",
        timestamp: new Date()
      };
      setMessages([welcome]);
      ZaraService.getInstance().initSession([welcome]);
      localStorage.removeItem(STORAGE_KEY);
      setIsSidebarOpen(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: 'Talk to Zara AI 🎀',
      text: 'Check out my emotional bestie Zara AI! She\'s always here for a chat.',
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShowShareSuccess(true);
        setTimeout(() => setShowShareSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Sharing failed', err);
    }
  };

  return (
    <div className="flex h-screen bg-[#fff1f2] overflow-hidden font-outfit">
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-pink-900 bg-opacity-20 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside 
        className={`fixed md:relative z-40 w-64 h-full bg-white bg-opacity-95 backdrop-blur-md border-r border-pink-100 transition-transform duration-300 transform ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0`}
      >
        <div className="p-6 flex flex-col h-full">
          <div className="flex items-center gap-3 mb-8">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-pink-400 to-rose-400 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-pink-100">
              Z
            </div>
            <div>
              <h1 className="font-bold text-gray-800 leading-none">Zara AI</h1>
              <span className="text-[10px] text-pink-500 font-bold uppercase tracking-wider">Pookie Edition 🎀</span>
            </div>
          </div>

          <nav className="space-y-2 flex-1 overflow-y-auto no-scrollbar">
            <button className="w-full text-left px-4 py-3 rounded-xl bg-pink-50 text-pink-600 font-bold flex items-center gap-3 transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              Chat Room
            </button>
            <button 
              onClick={handleShare}
              className="w-full text-left px-4 py-3 rounded-xl text-pink-500 hover:bg-pink-50 font-bold flex items-center gap-3 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              Share Zara
            </button>
            
            <div className="py-4 mt-4 border-t border-pink-50">
               <p className="text-[10px] text-pink-300 font-bold uppercase tracking-widest mb-3 px-2">Mood Check-in</p>
               <div className="grid grid-cols-2 gap-2">
                 {MOODS.map(m => (
                   <button 
                    key={m.label}
                    onClick={() => { handleMoodSelect(m); setIsSidebarOpen(false); }}
                    className="flex flex-col items-center justify-center p-2 bg-pink-50/50 rounded-xl hover:bg-pink-100 transition-colors border border-transparent hover:border-pink-200"
                   >
                     <span className="text-xl">{m.emoji}</span>
                     <span className="text-[10px] font-bold text-pink-500">{m.label}</span>
                   </button>
                 ))}
               </div>
            </div>

            <button 
              onClick={clearChatHistory}
              className="w-full text-left px-4 py-3 mt-4 rounded-xl text-red-400 hover:bg-red-50 font-medium flex items-center gap-3 transition-colors border border-dashed border-red-100"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Clear Memory
            </button>
          </nav>

          {showShareSuccess && (
            <div className="mb-4 p-2 bg-green-50 text-green-600 text-center rounded-lg text-xs font-bold animate-bounce">
              Link Copied! 🎀
            </div>
          )}

          <div className="mt-auto p-4 bg-rose-50 rounded-2xl border border-rose-100 shadow-sm">
            <p className="text-xs text-rose-700 font-bold mb-1 italic flex items-center gap-1.5">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" /></svg>
              ZARA'S NOTE
            </p>
            <p className="text-[11px] text-rose-600 leading-relaxed font-medium">
              "You are doing amazing today, pookie! I'll remember everything you tell me."
            </p>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-full bg-[#fff1f2] relative">
        <header className="h-16 md:h-20 bg-white bg-opacity-80 backdrop-blur-md border-b border-pink-100 px-4 md:px-8 flex items-center justify-between sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-3">
            <button 
              className="md:hidden p-2 text-pink-400 hover:bg-pink-50 rounded-lg transition-colors"
              onClick={() => setIsSidebarOpen(true)}
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div>
              <h2 className="font-bold text-gray-800 text-lg flex items-center gap-2">
                Zara <span className="text-sm font-normal text-pink-300">@pookie_bot</span>
              </h2>
              <div className="flex items-center gap-1.5">
                <div className={`w-2 h-2 rounded-full ${isQuotaExhausted ? 'bg-orange-400' : 'bg-pink-400 animate-pulse'}`}></div>
                <span className="text-[10px] text-pink-400 font-bold uppercase tracking-widest">
                  {isQuotaExhausted ? 'Resting tiny wings...' : 'Listening with love'}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleShare}
              className="bg-pink-100 text-pink-600 p-2 rounded-full px-4 text-xs font-bold hover:bg-pink-200 transition-colors flex items-center gap-2 shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 scroll-smooth bg-gradient-to-b from-white/20 to-transparent">
          <div className="max-w-4xl mx-auto">
            <div className="flex justify-center mb-8 text-center">
              <div className="flex flex-col items-center gap-2">
                <span className="bg-white border border-pink-100 text-pink-400 text-[10px] uppercase tracking-wider font-bold px-4 py-1.5 rounded-full shadow-sm">
                  Zara remembers your conversations 💖
                </span>
              </div>
            </div>
            
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            
            {isLoading && (
              <div className="flex justify-start mb-6">
                <div className="flex items-center gap-2 px-4 py-3 bg-white border border-pink-100 rounded-2xl shadow-sm">
                  <span className="flex gap-1.5">
                    <span className="w-2 h-2 bg-pink-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-2 h-2 bg-pink-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </span>
                  <span className="text-xs text-pink-400 font-bold italic">Zara is typing love...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="bg-white bg-opacity-90 backdrop-blur-md border-t border-pink-100 p-4 md:p-6 sticky bottom-0 z-30 pb-safe shadow-inner">
          {isQuotaExhausted && (
            <div className="max-w-4xl mx-auto mb-4 p-2 bg-orange-50 border border-orange-100 rounded-xl text-center">
              <p className="text-[10px] text-orange-600 font-bold uppercase">
                Zara is taking a short rest to recharge! Try again in a minute 🎀
              </p>
            </div>
          )}
          <form 
            onSubmit={handleSendMessage}
            className="max-w-4xl mx-auto relative group"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isQuotaExhausted ? "Zara is recharging... 😴" : "What's on your mind, pookie?..."}
              disabled={isQuotaExhausted}
              className={`w-full bg-pink-50/50 border-2 border-transparent focus:border-pink-200 rounded-2xl py-4 pl-6 pr-16 text-gray-700 focus:ring-0 transition-all resize-none max-h-32 shadow-sm font-medium ${isQuotaExhausted ? 'opacity-50 cursor-not-allowed' : ''}`}
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isLoading || isQuotaExhausted}
              className={`absolute right-3 bottom-3 p-2.5 rounded-xl transition-all ${
                !inputText.trim() || isLoading || isQuotaExhausted
                  ? 'bg-pink-100 text-pink-300 cursor-not-allowed'
                  : 'bg-gradient-to-tr from-pink-500 to-rose-500 text-white shadow-lg shadow-pink-200 hover:scale-105 active:scale-95'
              }`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </button>
          </form>
          <div className="mt-4 text-center">
            <p className="text-[10px] text-pink-300 font-bold tracking-tight uppercase">
              You are safe here with Zara 🎀✨
            </p>
          </div>
        </div>
      </main>

      {notification && (
        <NotificationToast 
          message={notification} 
          onClose={() => setNotification(null)}
          onClick={() => {
            setNotification(null);
            inputRef.current?.focus();
          }}
        />
      )}
    </div>
  );
};

export default App;
