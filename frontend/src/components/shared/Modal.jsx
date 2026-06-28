import React from 'react';
import { X } from 'lucide-react';

/**
 * Modal — Reusable modal component
 */
export default function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className={`glass-panel rounded-2xl w-full ${maxWidth} p-6 mx-4 max-h-[90vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-dark-text">{title}</h2>
            <button onClick={onClose} className="text-dark-muted hover:text-dark-text p-1">
              <X size={20} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
