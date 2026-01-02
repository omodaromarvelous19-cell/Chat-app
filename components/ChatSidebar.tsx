
import React from 'react';
import { ChatSession } from '../types';
import { PlusIcon, TrashIcon } from './Icons';

interface ChatSidebarProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  onDeleteSession: (id: string) => void;
}

const ChatSidebar: React.FC<ChatSidebarProps> = ({
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  onDeleteSession,
}) => {
  return (
    <aside className="w-80 border-r border-slate-800 bg-slate-900/50 flex flex-col h-full hidden md:flex">
      <div className="p-4">
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-blue-600 hover:bg-blue-500 transition-colors rounded-xl font-medium text-white shadow-lg shadow-blue-500/20"
        >
          <PlusIcon />
          <span>New Chat</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-2 space-y-1">
        <div className="px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          Recent Conversations
        </div>
        {sessions.map((session) => (
          <div
            key={session.id}
            className={`group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
              currentSessionId === session.id
                ? 'bg-slate-800 text-white shadow-inner'
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
            }`}
            onClick={() => onSelectSession(session.id)}
          >
            <div className="flex-1 truncate text-sm">
              {session.title || 'Untitled Chat'}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteSession(session.id);
              }}
              className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-opacity"
            >
              <TrashIcon />
            </button>
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold">
            U
          </div>
          <div>
            <div className="text-sm font-medium text-white">User Account</div>
            <div className="text-xs text-slate-500">Gemini Explorer</div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default ChatSidebar;
