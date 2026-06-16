import React, { useState } from 'react';
import { Send, Image } from 'lucide-react';

interface ChatInputProps {
  onSend: (content: string) => void;
  placeholder?: string;
  onAttachProductClick?: () => void;
}

export default function ChatInput({ 
  onSend, 
  placeholder = '메시지를 입력하세요...',
  onAttachProductClick 
}: ChatInputProps) {
  const [text, setText] = useState('');

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <form 
      onSubmit={handleSubmit}
      className="flex items-center gap-2.5 bg-white border border-gray-200/80 p-3 rounded-2xl shadow-sm"
    >
      {/* Decorative auxiliary media button option */}
      <button
        type="button"
        className="p-2 text-gray-400 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition-all duration-150 cursor-pointer hidden sm:block shrink-0"
        title="포카 및 피규어 소장품 실물 사진 공유 (준비 중)"
        onClick={() => alert('사진 파일 공유 기능은 곧 제공될 예정입니다! 😊')}
      >
        <Image size={18} />
      </button>

      {/* Product Attachment Option */}
      {onAttachProductClick && (
        <button
          type="button"
          onClick={onAttachProductClick}
          className="p-2 text-gray-500 hover:text-gray-950 hover:bg-gray-100 rounded-xl transition-all duration-150 cursor-pointer shrink-0 flex items-center gap-1 text-[13px] font-bold border border-dotted border-gray-200"
          title="내 출품 상품 멘션/첨부"
          id="chat-attach-product-btn"
        >
          <span>📦</span>
          <span className="hidden sm:inline">내 상품</span>
        </button>
      )}

      {/* Primary chat text input */}
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="flex-1 text-xs md:text-sm text-gray-900 focus:outline-none placeholder:text-gray-400 font-sans"
      />

      {/* Outgoing click release trigger button */}
      <button
        type="submit"
        disabled={!text.trim()}
        className={`p-2.5 rounded-xl transition-all duration-200 cursor-pointer flex items-center justify-center shrink-0 ${
          text.trim() 
            ? 'bg-gray-900 text-white hover:bg-gray-900 shadow-sm' 
            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
        }`}
      >
        <Send size={16} />
      </button>
    </form>
  );
}
