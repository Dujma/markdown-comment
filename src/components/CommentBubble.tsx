import { useEffect, useRef, useState } from 'react';

export interface BubbleState {
  visible: boolean;
  x: number;
  y: number;
  selectedText: string;
  sourceStart: number;
  sourceEnd: number;
}

interface CommentBubbleProps {
  bubble: BubbleState;
  onSubmit: (comment: string) => void;
  onCancel: () => void;
}

export default function CommentBubble({
  bubble,
  onSubmit,
  onCancel,
}: CommentBubbleProps) {
  const [text, setText] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (bubble.visible) {
      setText('');
      // Small delay to ensure DOM is ready
      requestAnimationFrame(() => textareaRef.current?.focus());
    }
  }, [bubble.visible, bubble.x, bubble.y]);

  // Click outside to cancel
  useEffect(() => {
    if (!bubble.visible) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onCancel();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [bubble.visible, onCancel]);

  if (!bubble.visible) return null;

  // Viewport clamping
  const bubbleWidth = 280;
  const bubbleHeight = 120;
  const x = Math.min(bubble.x, window.innerWidth - bubbleWidth - 16);
  const y = Math.min(bubble.y, window.innerHeight - bubbleHeight - 16);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (text.trim()) onSubmit(text.trim());
    }
    if (e.key === 'Escape') {
      onCancel();
    }
  };

  return (
    <div
      ref={ref}
      className="comment-bubble"
      style={{ left: x, top: y }}
    >
      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type your comment... (Enter to submit, Esc to cancel)"
        rows={2}
      />
      <div className="comment-bubble-actions">
        <button onClick={onCancel} className="btn-cancel">Cancel</button>
        <button
          onClick={() => text.trim() && onSubmit(text.trim())}
          className="btn-submit"
          disabled={!text.trim()}
        >
          Add
        </button>
      </div>
    </div>
  );
}
