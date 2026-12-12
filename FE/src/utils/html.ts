const ENTITIES: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
};

// Product descriptions were written in the web store's rich-text editor, so they are HTML.
// React Native cannot show HTML, so this turns it into plain text with paragraph breaks.
export function htmlToText(html: string): string {
  return html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|h[1-6])\s*>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/\s*li\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '') // remove every remaining tag
    .replace(/&[a-z]+;|&#\d+;/gi, (entity) => {
      if (ENTITIES[entity]) return ENTITIES[entity];
      const code = /^&#(\d+);$/.exec(entity);
      return code ? String.fromCharCode(Number(code[1])) : entity;
    })
    .replace(/[ \t ]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
