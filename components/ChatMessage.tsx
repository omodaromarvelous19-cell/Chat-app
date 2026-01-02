
import React from 'react';
import { Message, Role } from '../types';
import { UserIcon, BotIcon, GlobeIcon } from './Icons';

interface ChatMessageProps {
  message: Message;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === Role.USER;

  return (
    <div className={`flex gap-4 p-6 ${isUser ? '' : 'bg-slate-800/20 rounded-2xl border border-slate-800/30'}`}>
      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
        isUser ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-800 text-blue-400 border border-slate-700'
      }`}>
        {isUser ? <UserIcon /> : <BotIcon />}
      </div>
      
      <div className="flex-1 space-y-3 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tracking-tight text-slate-200">
            {isUser ? 'You' : 'Gemini AI'}
          </span>
          {message.isStreaming && (
            <span className="flex gap-1 h-3 items-end">
              <span className="w-1 h-1 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
              <span className="w-1 h-1 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '200ms' }}></span>
              <span className="w-1 h-1 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '400ms' }}></span>
            </span>
          )}
        </div>

        {message.attachments && message.attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 pb-2">
            {message.attachments.map((att, idx) => (
              <div key={idx} className="relative group">
                {att.mimeType.startsWith('image/') ? (
                  <img src={att.url} alt="attachment" className="max-w-xs rounded-xl border border-slate-700 shadow-xl" />
                ) : (
                  <div className="p-3 bg-slate-800 border border-slate-700 rounded-xl text-sm text-slate-300">
                    File: {att.mimeType}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="markdown-content text-slate-300 text-sm leading-relaxed whitespace-pre-wrap break-words">
          {message.text || (message.isStreaming ? '...' : '')}
        </div>

        {message.sources && message.sources.length > 0 && (
          <div className="pt-4 mt-4 border-t border-slate-800/50">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              <GlobeIcon />
              <span>Verified Sources</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {message.sources.map((source, idx) => (
                <a
                  key={idx}
                  href={source.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 bg-slate-800/50 hover:bg-slate-700 border border-slate-700/50 rounded-lg text-xs text-blue-400 transition-all flex items-center gap-2"
                >
                  <span className="truncate max-w-[200px]">{source.title || 'Source'}</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatMessage;
