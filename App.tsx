
import React, { useState, useEffect, useRef, useCallback } from 'react';
import ChatSidebar from './components/ChatSidebar';
import ChatInput from './components/ChatInput';
import ChatMessage from './components/ChatMessage';
import { ChatSession, Message, Role, Attachment } from './types';
import { sendMessageStream, extractGroundingSources } from './services/geminiService';

const LOCAL_STORAGE_KEY = 'gemini-nexus-sessions';

const App: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load from local storage
  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) setCurrentSessionId(parsed[0].id);
      } catch (e) {
        console.error("Failed to load sessions", e);
      }
    } else {
      handleNewChat();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save to local storage
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(sessions));
    }
  }, [sessions]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [sessions, currentSessionId]);

  const currentSession = sessions.find(s => s.id === currentSessionId);

  const handleNewChat = () => {
    const newSession: ChatSession = {
      id: crypto.randomUUID(),
      title: 'New Conversation',
      messages: [],
      createdAt: Date.now()
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
  };

  const handleDeleteSession = (id: string) => {
    setSessions(prev => {
      const filtered = prev.filter(s => s.id !== id);
      if (currentSessionId === id) {
        setCurrentSessionId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
    if (sessions.length <= 1) handleNewChat();
  };

  const handleSendMessage = async (text: string, attachments: Attachment[]) => {
    if (!currentSessionId) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: Role.USER,
      text,
      attachments
    };

    const botMessageId = crypto.randomUUID();
    const botPlaceholder: Message = {
      id: botMessageId,
      role: Role.MODEL,
      text: '',
      isStreaming: true
    };

    // Update session title if it's the first message
    setSessions(prev => prev.map(s => {
      if (s.id === currentSessionId) {
        const title = s.messages.length === 0 ? (text.slice(0, 40) || 'Image Analysis') : s.title;
        return {
          ...s,
          title,
          messages: [...s.messages, userMessage, botPlaceholder]
        };
      }
      return s;
    }));

    setIsLoading(true);
    let fullResponseText = '';
    let finalResponse: any = null;

    try {
      const stream = sendMessageStream(
        text,
        currentSession?.messages || [],
        attachments.map(a => ({ mimeType: a.mimeType, data: a.data }))
      );

      for await (const chunk of stream) {
        fullResponseText += chunk.text || '';
        finalResponse = chunk; // Store last chunk for grounding metadata
        
        setSessions(prev => prev.map(s => {
          if (s.id === currentSessionId) {
            return {
              ...s,
              messages: s.messages.map(m => 
                m.id === botMessageId ? { ...m, text: fullResponseText } : m
              )
            };
          }
          return s;
        }));
      }

      // Final processing (Grounding)
      const sources = finalResponse ? extractGroundingSources(finalResponse) : [];
      
      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          return {
            ...s,
            messages: s.messages.map(m => 
              m.id === botMessageId ? { ...m, text: fullResponseText, sources, isStreaming: false } : m
            )
          };
        }
        return s;
      }));

    } catch (error) {
      console.error("Gemini API Error:", error);
      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          return {
            ...s,
            messages: s.messages.map(m => 
              m.id === botMessageId ? { ...m, text: "I encountered an error. Please check your API configuration.", isStreaming: false } : m
            )
          };
        }
        return s;
      }));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden font-sans">
      <ChatSidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={setCurrentSessionId}
        onNewChat={handleNewChat}
        onDeleteSession={handleDeleteSession}
      />
      
      <main className="flex-1 flex flex-col relative h-full">
        {/* Header */}
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-950/50 backdrop-blur-md sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
               {/* Mobile menu could go here */}
            </div>
            <h1 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-500">
              Oracle AI
            </h1>
            <div className="px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-[10px] font-bold text-blue-400 tracking-tighter">
              BETA v3.0
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
              </span>
              <span className="text-xs text-slate-400 font-medium">Flash Model Ready</span>
            </div>
          </div>
        </header>

        {/* Message Area */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto custom-scrollbar bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-slate-900/40 via-transparent to-transparent"
        >
          <div className="max-w-4xl mx-auto divide-y divide-slate-800/30">
            {currentSession && currentSession.messages.length > 0 ? (
              currentSession.messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4 space-y-6">
                <div className="w-16 h-16 bg-blue-600/10 rounded-2xl flex items-center justify-center text-blue-500 border border-blue-500/20 animate-pulse">
                  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z"/><path d="M12 6v6l4 2"/></svg>
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl font-bold tracking-tight text-white">How can I help you today?</h2>
                  <p className="text-slate-400 max-w-md mx-auto">
                    I'm Oracle, your multimodal AI assistant powered by Gemini. Ask me anything, or upload an image to start.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl w-full">
                  {[
                    "What's the latest in AI research?",
                    "Help me write a Python script for data analysis",
                    "Explain quantum entanglement like I'm five",
                    "Analyze the attached screenshot"
                  ].map((suggestion, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendMessage(suggestion, [])}
                      className="text-left px-4 py-3 rounded-xl border border-slate-800 bg-slate-900/50 hover:bg-slate-800 hover:border-slate-700 transition-all text-sm text-slate-300 group"
                    >
                      {suggestion}
                      <span className="block text-[10px] text-slate-500 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">Click to try &rarr;</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
      </main>
    </div>
  );
};

export default App;
