// PokeAPI's long effect texts are a little markdown: paragraphs split by blank
// lines, "* " bullet lists, pipe tables (Magnitude, Flail, Camouflage...),
// `code` for formulas and *emphasis* ("*Bug*:"). This renders that subset to
// safe HTML for the move, ability and item pages. Anything else stays text.

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** `code`, **strong** and *em* inside one line; everything else escaped. */
function inline(s: string): string {
  return s.split('`').map((part, i) => {
    if (i % 2) return `<code>${esc(part)}</code>`;
    return esc(part)
      .replace(/\*\*([^*\s][^*]*?)\*\*/g, '<strong>$1</strong>')
      // *word* only when the stars hug the text: "64 * HP" is a multiplication.
      .replace(/(^|[^\w*])\*([^*\s][^*]*?[^*\s]|[^*\s])\*(?![\w*])/g, '$1<em>$2</em>');
  }).join('');
}

const cells = (line: string) => line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
const isRule = (line: string) => /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line);

function table(lines: string[]): string {
  const align = cells(lines[1]).map((c) => (c.endsWith(':') && !c.startsWith(':') ? ' class="n"' : ''));
  const row = (line: string, tag: 'th' | 'td') =>
    `<tr>${cells(line).map((c, i) => `<${tag}${align[i] ?? ''}>${inline(c)}</${tag}>`).join('')}</tr>`;
  return `<div class="effect-table-wrap"><table class="effect-table"><thead>${row(lines[0], 'th')}</thead><tbody>${lines.slice(2).map((l) => row(l, 'td')).join('')}</tbody></table></div>`;
}

/**
 * Markdown blocks to HTML. The first paragraph is left bare (no <p>) so a
 * label in front of it, like "In battle:", runs into its first sentence.
 */
export function effectHtml(text: string): string {
  const out: string[] = [];
  text.trim().split(/\n\s*\n/).forEach((block, n) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length >= 2 && lines[0].includes('|') && isRule(lines[1])) {
      out.push(table(lines));
    } else if (lines.every((l) => /^[*-]\s+/.test(l))) {
      out.push(`<ul>${lines.map((l) => `<li>${inline(l.replace(/^[*-]\s+/, ''))}</li>`).join('')}</ul>`);
    } else {
      const html = inline(lines.join(' '));
      out.push(n === 0 ? html : `<p>${html}</p>`);
    }
  });
  return out.join('');
}
