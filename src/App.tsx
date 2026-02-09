import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Toolbar from './components/Toolbar';
import PreviewMode from './components/PreviewMode';
import CodeMode from './components/CodeMode';
import CommentBubble, { type BubbleState } from './components/CommentBubble';
import CommentsSidebar from './components/CommentsSidebar';
import { openFile, saveFile, copyToClipboard, type FileState } from './lib/file-io';
import { insertComment, deleteComment, parseCriticMarkup, generatePrompt } from './lib/criticmarkup';
import './App.css';

const INITIAL_BUBBLE: BubbleState = {
  visible: false,
  x: 0,
  y: 0,
  selectedText: '',
  sourceStart: 0,
  sourceEnd: 0,
};

const SAMPLE_MARKDOWN = `# Welcome to Markdown Comments

Select any text in **preview mode** to add a comment.

## How it works

1. Open a \`.md\` file or edit the sample below
2. Switch to **Preview** mode
3. Select text to add a CriticMarkup comment
4. Switch to **Code** mode to see the raw markup
5. Save or copy the annotated file

## Example

This is a paragraph with {==some highlighted text==}{>>This is an example comment<<} that demonstrates CriticMarkup.

Try selecting text above to add your own comments!
`;

export default function App() {
  const [markdown, setMarkdown] = useState(SAMPLE_MARKDOWN);
  const [mode, setMode] = useState<'preview' | 'code'>('preview');
  const [fileState, setFileState] = useState<FileState>({
    name: '',
    handle: null,
  });
  const [bubble, setBubble] = useState<BubbleState>(INITIAL_BUBBLE);
  const [toast, setToast] = useState('');
  const [autoSave, setAutoSave] = useState(true);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-save: debounce write to file handle when markdown changes
  useEffect(() => {
    if (!autoSave || !fileState.handle) return;

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);

    autoSaveTimer.current = setTimeout(async () => {
      try {
        const writable = await fileState.handle!.createWritable();
        await writable.write(markdown);
        await writable.close();
      } catch {
        // Silently fail — user can still manually save
      }
    }, 1000);

    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [markdown, autoSave, fileState.handle]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  const handleOpen = useCallback(async () => {
    try {
      const result = await openFile();
      setMarkdown(result.content);
      setFileState(result.fileState);
    } catch {
      // User cancelled
    }
  }, []);

  const handleSave = useCallback(async () => {
    try {
      const newState = await saveFile(markdown, fileState);
      setFileState(newState);
      showToast('Saved!');
    } catch {
      showToast('Save failed');
    }
  }, [markdown, fileState]);

  const handleCopy = useCallback(async () => {
    try {
      await copyToClipboard(markdown);
      showToast('Copied to clipboard!');
    } catch {
      showToast('Copy failed');
    }
  }, [markdown]);

  const handleGeneratePrompt = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(generatePrompt());
      showToast('Prompt copied to clipboard!');
    } catch {
      showToast('Failed to copy prompt');
    }
  }, []);

  const handleDelete = useCallback(
    (commentId: string) => {
      setMarkdown((prev) => deleteComment(prev, commentId));
    },
    []
  );

  const handleSelect = useCallback(
    (info: {
      selectedText: string;
      sourceStart: number;
      sourceEnd: number;
      x: number;
      y: number;
    }) => {
      setBubble({
        visible: true,
        x: info.x,
        y: info.y,
        selectedText: info.selectedText,
        sourceStart: info.sourceStart,
        sourceEnd: info.sourceEnd,
      });
    },
    []
  );

  const handleBubbleSubmit = useCallback(
    (comment: string) => {
      setMarkdown((prev) =>
        insertComment(prev, bubble.sourceStart, bubble.sourceEnd, comment)
      );
      setBubble(INITIAL_BUBBLE);
    },
    [bubble.sourceStart, bubble.sourceEnd]
  );

  const handleBubbleCancel = useCallback(() => {
    setBubble(INITIAL_BUBBLE);
  }, []);

  const comments = useMemo(() => parseCriticMarkup(markdown), [markdown]);

  const handleNavigate = useCallback((commentId: string) => {
    const el = document.querySelector(`[data-comment-id="${commentId}"].cm-highlight`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('cm-flash');
      setTimeout(() => el.classList.remove('cm-flash'), 1200);
    }
  }, []);

  return (
    <div className="app">
      <Toolbar
        fileName={fileState.name}
        mode={mode}
        hasContent={markdown.length > 0}
        hasComments={comments.length > 0}
        autoSave={autoSave}
        onAutoSaveChange={setAutoSave}
        onOpen={handleOpen}
        onSave={handleSave}
        onCopy={handleCopy}
        onGeneratePrompt={handleGeneratePrompt}
        onModeChange={setMode}
      />
      <div className="editor-area">
        {mode === 'preview' ? (
          <>
            <PreviewMode
              markdown={markdown}
              activeSelection={
                bubble.visible
                  ? { start: bubble.sourceStart, end: bubble.sourceEnd }
                  : undefined
              }
              onDelete={handleDelete}
              onSelect={handleSelect}
            />
            <CommentsSidebar comments={comments} onNavigate={handleNavigate} />
          </>
        ) : (
          <CodeMode value={markdown} onChange={setMarkdown} />
        )}
      </div>
      <CommentBubble
        bubble={bubble}
        onSubmit={handleBubbleSubmit}
        onCancel={handleBubbleCancel}
      />
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
