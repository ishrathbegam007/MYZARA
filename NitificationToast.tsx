
import React, { useEffect, useState } from 'react';

interface NotificationToastProps {
  message: string;
  onClose: () => void;
  onClick: () => void;
}

const NotificationToast: React.FC<NotificationToastProps> = ({ message, onClose, onClick }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onClose, 500); // Wait for transition
    }, 8000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div 
      className={`fixed top-4 right-4 z-50 transform transition-all duration-500 ease-out ${
        isVisible ? 'translate-y-0 opacity-100' : '-translate-y-12 opacity-0'
      }`}
    >
      <div 
        onClick={onClick}
        className="bg-white border-l-4 border-pink-400 p-4 rounded-lg shadow-xl max-w-sm cursor-pointer hover:bg-pink-50 transition-colors"
      >
        <div className="flex items-start">
          <div className="flex-shrink-0">
            <div className="h-10 w-10 rounded-full bg-pink-100 flex items-center justify-center text-pink-500 font-bold text-xl">
              Z
            </div>
          </div>
          <div className="ml-3">
            <p className="text-sm font-semibold text-gray-900">Zara AI ✨</p>
            <p className="mt-1 text-sm text-gray-600 leading-tight">{message}</p>
          </div>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="ml-4 flex-shrink-0 text-gray-400 hover:text-gray-500"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotificationToast;
