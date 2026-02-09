const CRITIC_RE = /\{==([^]*?)==\}\{>>[^]*?<<\}/g;

/**
 * Check if a source range overlaps with any CriticMarkup block.
 */
export function isInsideComment(source: string, start: number, end: number): boolean {
  const re = new RegExp(CRITIC_RE.source, 'g');
  let match: RegExpExecArray | null;

  while ((match = re.exec(source)) !== null) {
    const blockStart = match.index;
    const blockEnd = match.index + match[0].length;
    // Overlap: ranges overlap if one starts before the other ends
    if (start < blockEnd && end > blockStart) {
      return true;
    }
  }

  return false;
}

interface OffsetMapping {
  cleanText: string;
  toSource: number[]; // cleanText index → source index
}

/**
 * Build a "clean" version of the source with CriticMarkup stripped
 * (keeping highlighted text), and an offset array mapping clean→source positions.
 */
function buildOffsetMapping(source: string): OffsetMapping {
  const toSource: number[] = [];
  let cleanText = '';
  let cursor = 0;

  const re = new RegExp(CRITIC_RE.source, 'g');
  let match: RegExpExecArray | null;

  while ((match = re.exec(source)) !== null) {
    // Copy text before this markup
    const before = source.slice(cursor, match.index);
    for (let i = 0; i < before.length; i++) {
      toSource.push(cursor + i);
    }
    cleanText += before;

    // The highlighted text portion — map each char to its position in source
    const hlText = match[1];
    const hlStartInSource = match.index + '{=='.length;
    for (let i = 0; i < hlText.length; i++) {
      toSource.push(hlStartInSource + i);
    }
    cleanText += hlText;

    cursor = match.index + match[0].length;
  }

  // Copy remaining text
  const remaining = source.slice(cursor);
  for (let i = 0; i < remaining.length; i++) {
    toSource.push(cursor + i);
  }
  cleanText += remaining;

  // One extra entry for end-of-string positions
  toSource.push(source.length);

  return { cleanText, toSource };
}

/**
 * Given selected text from the preview, find the corresponding range in the
 * raw markdown source. Uses surrounding context for disambiguation.
 */
export function findSourceRange(
  source: string,
  selectedText: string,
  contextBefore: string = '',
  contextAfter: string = ''
): { start: number; end: number } | null {
  const { cleanText, toSource } = buildOffsetMapping(source);

  // Find all occurrences of selectedText in cleanText
  const candidates: number[] = [];
  let searchFrom = 0;
  while (true) {
    const idx = cleanText.indexOf(selectedText, searchFrom);
    if (idx === -1) break;
    candidates.push(idx);
    searchFrom = idx + 1;
  }

  if (candidates.length === 0) return null;

  // If only one match, use it
  if (candidates.length === 1) {
    const cleanStart = candidates[0];
    const cleanEnd = cleanStart + selectedText.length;
    return {
      start: toSource[cleanStart],
      end: toSource[cleanEnd],
    };
  }

  // Disambiguate using context
  let bestIdx = candidates[0];
  let bestScore = -1;

  for (const idx of candidates) {
    let score = 0;
    if (contextBefore) {
      const precedingClean = cleanText.slice(
        Math.max(0, idx - contextBefore.length),
        idx
      );
      if (precedingClean.endsWith(contextBefore)) score += 2;
      else if (precedingClean.includes(contextBefore.slice(-20))) score += 1;
    }
    if (contextAfter) {
      const followingClean = cleanText.slice(
        idx + selectedText.length,
        idx + selectedText.length + contextAfter.length
      );
      if (followingClean.startsWith(contextAfter)) score += 2;
      else if (followingClean.includes(contextAfter.slice(0, 20))) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  }

  const cleanStart = bestIdx;
  const cleanEnd = cleanStart + selectedText.length;
  return {
    start: toSource[cleanStart],
    end: toSource[cleanEnd],
  };
}
