
import React from 'react';
import { Message } from '../types';

interface MessageBubbleProps {
  message: Message;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isZara = message.role === 'model';

  return (
    <div className={`flex w-full mb-6 ${isZara ? 'justify-start' : 'justify-end'}`}>
      <div className={`flex max-w-[85%] md:max-w-[70%] ${isZara ? 'flex-row' : 'flex-row-reverse'}`}>
        {isZara && (
          <div className="flex-shrink-0 h-9 w-9 rounded-full bg-gradient-to-br from-pink-400 to-rose-400 flex items-center justify-center text-white text-xs font-bold mr-2 mt-auto shadow-sm">
            Z
          </div>
        )}
        <div 
          className={`px-4 py-3 rounded-2xl shadow-sm text-sm md:text-base ${
            isZara 
              ? 'bg-white text-gray-800 rounded-bl-none border border-pink-100' 
              : 'bg-pink-500 text-white rounded-br-none shadow-pink-200 shadow-lg'
          }`}
        >
          <div className="whitespace-pre-wrap">{message.text}</div>
          <div 
            className={`text-[10px] mt-1 opacity-70 font-medium ${
              isZara ? 'text-pink-400' : 'text-pink-100'
            }`}
          >
            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
