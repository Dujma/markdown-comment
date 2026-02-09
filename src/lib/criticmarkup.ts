export interface CriticComment {
  id: string;
  type: 'highlight';
  highlightedText: string;
  comment: string;
  start: number;
  end: number;
}

const HIGHLIGHT_COMMENT_RE = /\{==([^]*?)==\}\{>>([^]*?)<<\}/g;

export function parseCriticMarkup(source: string): CriticComment[] {
  const comments: CriticComment[] = [];
  const re = new RegExp(HIGHLIGHT_COMMENT_RE.source, 'g');
  let match: RegExpExecArray | null;

  while ((match = re.exec(source)) !== null) {
    comments.push({
      id: `cm-${match.index}`,
      type: 'highlight',
      highlightedText: match[1],
      comment: match[2],
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  return comments.sort((a, b) => a.start - b.start);
}

export function preprocessForPreview(
  source: string,
  activeSelection?: { start: number; end: number }
): string {
  const comments = parseCriticMarkup(source);
  let result = '';
  let cursor = 0;

  for (const c of comments) {
    result += injectActiveSelection(source, cursor, c.start, activeSelection);
    const escapedComment = escapeHtml(c.comment);
    result +=
      `<span class="cm-highlight" data-comment-id="${c.id}">` +
      c.highlightedText +
      `<span class="cm-tooltip">` +
      `<span class="cm-badge">${escapedComment}</span>` +
      `<button class="cm-delete" data-comment-id="${c.id}" title="Remove comment">\u00d7</button>` +
      `</span>` +
      `</span>`;
    cursor = c.end;
  }

  result += injectActiveSelection(source, cursor, source.length, activeSelection);
  return result;
}

/**
 * Copy a slice of source, wrapping the activeSelection range in a <mark> if it overlaps.
 */
function injectActiveSelection(
  source: string,
  from: number,
  to: number,
  sel?: { start: number; end: number }
): string {
  if (!sel) return source.slice(from, to);

  const overlapStart = Math.max(from, sel.start);
  const overlapEnd = Math.min(to, sel.end);

  if (overlapStart >= overlapEnd) return source.slice(from, to);

  return (
    source.slice(from, overlapStart) +
    `<mark class="cm-active-selection">` +
    source.slice(overlapStart, overlapEnd) +
    `</mark>` +
    source.slice(overlapEnd, to)
  );
}

export function insertComment(
  source: string,
  start: number,
  end: number,
  comment: string
): string {
  const before = source.slice(0, start);
  const selected = source.slice(start, end);
  const after = source.slice(end);
  return before + `{==${selected}==}{>>${comment}<<}` + after;
}

export function deleteComment(source: string, commentId: string): string {
  const comments = parseCriticMarkup(source);
  const target = comments.find((c) => c.id === commentId);
  if (!target) return source;

  const before = source.slice(0, target.start);
  const after = source.slice(target.end);
  return before + target.highlightedText + after;
}

/**
 * Generate a short AI prompt instructing it to apply CriticMarkup comments.
 */
export function generatePrompt(): string {
  return (
    `I have reviewed the document and added comments using CriticMarkup syntax ` +
    `({==highlighted text==}{>>comment<<}). ` +
    `Please review the comments, ask if anything is unclear, or implement them straightaway if everything is clear.`
  );
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
