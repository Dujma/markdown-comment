export interface FileState {
  name: string;
  handle: FileSystemFileHandle | null;
}

export async function openFile(): Promise<{ content: string; fileState: FileState }> {
  // Try File System Access API (Chromium)
  if ('showOpenFilePicker' in window) {
    const [handle] = await window.showOpenFilePicker({
      types: [
        {
          description: 'Markdown files',
          accept: { 'text/markdown': ['.md', '.markdown'] },
        },
      ],
    });
    const file = await handle.getFile();
    const content = await file.text();
    return { content, fileState: { name: file.name, handle } };
  }

  // Fallback: hidden file input
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.md,.markdown,text/markdown';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        reject(new Error('No file selected'));
        return;
      }
      const content = await file.text();
      resolve({ content, fileState: { name: file.name, handle: null } });
    };
    input.click();
  });
}

export async function saveFile(
  content: string,
  fileState: FileState
): Promise<FileState> {
  // Try writing to existing handle
  if (fileState.handle) {
    const writable = await fileState.handle.createWritable();
    await writable.write(content);
    await writable.close();
    return fileState;
  }

  // Try Save As via File System Access API
  if ('showSaveFilePicker' in window) {
    const handle = await window.showSaveFilePicker({
      suggestedName: fileState.name || 'document.md',
      types: [
        {
          description: 'Markdown files',
          accept: { 'text/markdown': ['.md'] },
        },
      ],
    });
    const writable = await handle.createWritable();
    await writable.write(content);
    await writable.close();
    return { name: handle.name, handle };
  }

  // Fallback: download as blob
  const blob = new Blob([content], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileState.name || 'document.md';
  a.click();
  URL.revokeObjectURL(url);
  return fileState;
}

export async function copyToClipboard(content: string): Promise<void> {
  await navigator.clipboard.writeText(content);
}
