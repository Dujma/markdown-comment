import CodeMirror from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { EditorView } from '@codemirror/view';

interface CodeModeProps {
  value: string;
  onChange: (value: string) => void;
}

export default function CodeMode({ value, onChange }: CodeModeProps) {
  return (
    <div className="code-mode">
      <CodeMirror
        value={value}
        onChange={onChange}
        extensions={[markdown(), EditorView.lineWrapping]}
        height="100%"
        theme="dark"
        basicSetup={{
          lineNumbers: true,
          foldGutter: false,
          highlightActiveLine: true,
        }}
      />
    </div>
  );
}
