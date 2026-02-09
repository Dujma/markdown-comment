interface ToolbarProps {
  fileName: string;
  mode: 'preview' | 'code';
  hasContent: boolean;
  hasComments: boolean;
  autoSave: boolean;
  onAutoSaveChange: (enabled: boolean) => void;
  onOpen: () => void;
  onSave: () => void;
  onCopy: () => void;
  onGeneratePrompt: () => void;
  onModeChange: (mode: 'preview' | 'code') => void;
}

export default function Toolbar({
  fileName,
  mode,
  hasContent,
  hasComments,
  autoSave,
  onAutoSaveChange,
  onOpen,
  onSave,
  onCopy,
  onGeneratePrompt,
  onModeChange,
}: ToolbarProps) {
  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <button onClick={onOpen}>Open</button>
        <button onClick={onSave} disabled={!hasContent}>
          Save
        </button>
        <button onClick={onCopy} disabled={!hasContent}>
          Copy
        </button>
        <button
          className="btn-generate"
          onClick={onGeneratePrompt}
          disabled={!hasComments}
        >
          Copy Prompt
        </button>
        <label className="toolbar-autosave">
          <input
            type="checkbox"
            checked={autoSave}
            onChange={(e) => onAutoSaveChange(e.target.checked)}
          />
          Auto-save
        </label>
        {fileName && <span className="toolbar-filename">{fileName}</span>}
      </div>
      <div className="toolbar-right">
        <button
          className={mode === 'preview' ? 'active' : ''}
          onClick={() => onModeChange('preview')}
        >
          Preview
        </button>
        <button
          className={mode === 'code' ? 'active' : ''}
          onClick={() => onModeChange('code')}
        >
          Code
        </button>
      </div>
    </div>
  );
}
