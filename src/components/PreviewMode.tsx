import { useCallback, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { preprocessForPreview } from '../lib/criticmarkup';
import { findSourceRange, isInsideComment } from '../lib/source-mapping';

interface PreviewModeProps {
  markdown: string;
  activeSelection?: { start: number; end: number };
  onDelete: (commentId: string) => void;
  onSelect: (info: {
    selectedText: string;
    sourceStart: number;
    sourceEnd: number;
    x: number;
    y: number;
  }) => void;
}

export default function PreviewMode({
  markdown: rawMarkdown,
  activeSelection,
  onDelete,
  onSelect,
}: PreviewModeProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const processedMarkdown = preprocessForPreview(rawMarkdown, activeSelection);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains('cm-delete')) {
        e.preventDefault();
        e.stopPropagation();
        const commentId = target.getAttribute('data-comment-id');
        if (commentId) onDelete(commentId);
      }
    },
    [onDelete]
  );

  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount) return;

    const selectedText = selection.toString().trim();
    if (!selectedText) return;

    // Don't trigger on badge/button text
    const anchorNode = selection.anchorNode;
    if (anchorNode) {
      const parent =
        anchorNode.nodeType === Node.ELEMENT_NODE
          ? (anchorNode as Element)
          : anchorNode.parentElement;
      if (
        parent?.closest('.cm-badge') ||
        parent?.closest('.cm-delete')
      ) {
        return;
      }
    }

    // Get surrounding context for disambiguation
    const range = selection.getRangeAt(0);
    const container = containerRef.current;
    if (!container) return;

    const textContent = container.textContent || '';
    // Approximate context: find text just before and after selection in the preview
    const fullText = textContent;
    const selIdx = fullText.indexOf(selectedText);
    const contextBefore = selIdx > 0 ? fullText.slice(Math.max(0, selIdx - 30), selIdx) : '';
    const contextAfter =
      selIdx >= 0
        ? fullText.slice(selIdx + selectedText.length, selIdx + selectedText.length + 30)
        : '';

    const sourceRange = findSourceRange(
      rawMarkdown,
      selectedText,
      contextBefore,
      contextAfter
    );

    if (!sourceRange) return;

    // Don't allow commenting on text that's already inside a CriticMarkup block
    if (isInsideComment(rawMarkdown, sourceRange.start, sourceRange.end)) return;

    const rect = range.getBoundingClientRect();
    onSelect({
      selectedText,
      sourceStart: sourceRange.start,
      sourceEnd: sourceRange.end,
      x: rect.left + rect.width / 2,
      y: rect.bottom + 8,
    });

    selection.removeAllRanges();
  }, [rawMarkdown, onSelect]);

  return (
    <div
      className="preview-mode"
      ref={containerRef}
      onClick={handleClick}
      onMouseUp={handleMouseUp}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
        {processedMarkdown}
      </ReactMarkdown>
    </div>
  );
}
