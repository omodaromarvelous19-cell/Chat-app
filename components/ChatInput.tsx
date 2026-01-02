
import React, { useState, useRef } from 'react';
import { PaperclipIcon, SendIcon, TrashIcon } from './Icons';
import { Attachment } from '../types';

interface ChatInputProps {
  onSendMessage: (text: string, attachments: Attachment[]) => void;
  isLoading: boolean;
}

const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, isLoading }) => {
  const [inputText, setInputText] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    // Cast Array.from result to File[] to fix 'unknown' type issues
    (Array.from(files) as File[]).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const base64 = (event.target.result as string).split(',')[1];
          const newAttachment: Attachment = {
            mimeType: file.type,
            data: base64,
            url: URL.createObjectURL(file),
          };
          setAttachments((prev) => [...prev, newAttachment]);
        }
      };
      reader.readAsDataURL(file);
    });
    // Clear the input so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSend = () => {
    if ((!inputText.trim() && attachments.length === 0) || isLoading) return;
    onSendMessage(inputText, attachments);
    setInputText('');
    setAttachments([]);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const removeAttachment = (index: number) => {
    const att = attachments[index];
    URL.revokeObjectURL(att.url);
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="p-4 bg-slate-900/80 backdrop-blur-md border-t border-slate-800 sticky bottom-0 z-10">
      <div className="max-w-4xl mx-auto space-y-3">
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 pb-2">
            {attachments.map((att, idx) => (
              <div key={idx} className="relative group">
                {att.mimeType.startsWith('image/') ? (
                  <img src={att.url} alt="upload" className="w-20 h-20 object-cover rounded-lg border border-slate-700 shadow-lg" />
                ) : (
                  <div className="w-20 h-20 flex flex-col items-center justify-center bg-slate-800 rounded-lg border border-slate-700 text-[10px] text-slate-400 text-center p-1">
                    <PaperclipIcon />
                    <span className="mt-1 truncate w-full">{att.mimeType}</span>
                  </div>
                )}
                <button
                  onClick={() => removeAttachment(idx)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="relative flex items-end gap-2 bg-slate-800/50 border border-slate-700 rounded-2xl p-2 focus-within:ring-2 focus-within:ring-blue-500/50 focus-within:border-blue-500 transition-all shadow-xl">
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            multiple
            accept="image/*,application/pdf"
            onChange={handleFileChange}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-3 text-slate-400 hover:text-white transition-colors"
            title="Attach file"
          >
            <PaperclipIcon />
          </button>
          
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Type your message here..."
            className="flex-1 bg-transparent border-none focus:ring-0 text-white placeholder-slate-500 py-3 resize-none max-h-48 custom-scrollbar text-sm leading-relaxed"
            rows={1}
            style={{ minHeight: '44px' }}
          />

          <button
            onClick={handleSend}
            disabled={(!inputText.trim() && attachments.length === 0) || isLoading}
            className={`p-3 rounded-xl transition-all ${
              (!inputText.trim() && attachments.length === 0) || isLoading
                ? 'text-slate-600 bg-slate-800 cursor-not-allowed'
                : 'text-white bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-500/20'
            }`}
          >
            <SendIcon />
          </button>
        </div>
        <div className="text-[10px] text-center text-slate-500 uppercase tracking-widest font-medium pt-1">
          Gemini 3 Flash • Multimodal Intelligence
        </div>
      </div>
    </div>
  );
};

export default ChatInput;
