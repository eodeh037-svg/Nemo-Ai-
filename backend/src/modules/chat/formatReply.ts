const MAX_REPLY_LENGTH = 12_000;

const collapseBlankLines = (value: string): string => value.replace(/\n{3,}/g, '\n\n');

/**
 * Normalizes model output into clean plain text for the existing mobile chat UI
 * (which renders raw strings). This is a safety net: the prompt also instructs
 * plain text, but models may still emit Markdown.
 *
 * The rules are intentionally conservative so we don't mangle financial figures,
 * minus signs, decimals, dates, or ordinary punctuation.
 */
export const formatChatReply = (raw: string): string => {
  let text = raw.replace(/\r\n/g, '\n').trim();
  if (!text) return '';

  const lines = text.split('\n').map((line) => {
    let next = line;

    // Markdown headings (#, ##, ### ...) -> plain heading text.
    next = next.replace(/^\s{0,3}#{1,6}\s+/, '');
    // Remove trailing heading hashes (e.g. "## Title ##").
    next = next.replace(/\s+#{1,6}\s*$/, '');

    // Markdown bullets at line start -> readable bullet. Only when followed by a
    // space (so we don't touch "-500" or negative numbers).
    next = next.replace(/^(\s*)[-*+]\s+/, '$1• ');

    // Blockquote marker.
    next = next.replace(/^\s{0,3}>\s?/, '');

    // Bold/italic markers (paired). Run bold first.
    next = next.replace(/\*\*(.+?)\*\*/g, '$1');
    next = next.replace(/__(.+?)__/g, '$1');
    // Single-star emphasis: only when it clearly wraps words (not math like 2*3).
    next = next.replace(/(^|[^\w*])\*([A-Za-z][^*\n]*?)\*(?=[^\w*]|$)/g, '$1$2');
    next = next.replace(/(^|[^\w_])_([A-Za-z][^_\n]*?)_(?=[^\w_]|$)/g, '$1$2');

    // Inline code.
    next = next.replace(/`([^`\n]+)`/g, '$1');

    return next.trimEnd();
  });

  text = collapseBlankLines(lines.join('\n')).trim();

  // Final safety: if formatting somehow emptied the content, fall back to a
  // de-marked version of the original rather than returning nothing.
  if (!text) {
    text = raw
      .replace(/\r\n/g, '\n')
      .replace(/[*_`#>]/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  return text.slice(0, MAX_REPLY_LENGTH);
};
