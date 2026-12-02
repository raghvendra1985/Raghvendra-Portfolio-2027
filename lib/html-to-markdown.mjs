const SKIP_TAGS = new Set(['script', 'style', 'noscript', 'svg', 'template']);
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

function decode(text) {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&');
}

function parseAttrs(raw) {
  const attrs = {};
  const re = /([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;
  while ((match = re.exec(raw))) {
    attrs[match[1].toLowerCase()] = decode(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return attrs;
}

function stripNonContent(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, '')
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, '')
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '');
}

function parseHtml(html) {
  const root = {tag: '#root', attrs: {}, children: []};
  const stack = [root];
  const re = /<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g;
  let index = 0;
  while (index < html.length) {
    re.lastIndex = index;
    const match = re.exec(html);
    if (!match) {
      const text = decode(html.slice(index));
      if (text) stack.at(-1).children.push({tag: '#text', text});
      break;
    }
    if (match.index > index) {
      const text = decode(html.slice(index, match.index));
      if (text) stack.at(-1).children.push({tag: '#text', text});
    }
    if (match[1]) {
      const name = match[1].toLowerCase();
      while (stack.length > 1 && stack.at(-1).tag !== name) stack.pop();
      if (stack.length > 1) stack.pop();
    } else {
      const tag = match[2].toLowerCase();
      const node = {tag, attrs: parseAttrs(match[3] || ''), children: []};
      stack.at(-1).children.push(node);
      if (!match[4] && !VOID_TAGS.has(tag)) stack.push(node);
    }
    index = re.lastIndex;
  }
  return root;
}

function isHidden(node) {
  if (node.tag === '#text' || node.tag === '#root') return false;
  if (SKIP_TAGS.has(node.tag)) return true;
  if (Object.prototype.hasOwnProperty.call(node.attrs, 'hidden')) return true;
  return /display\s*:\s*none/i.test(node.attrs.style || '');
}

function absolutize(href, pageUrl) {
  if (!href || href.startsWith('javascript:') || href.startsWith('data:')) return '';
  try { return new URL(href, pageUrl).href; }
  catch { return href; }
}

function collapse(text) {
  return text.replace(/[ \t]*\n[ \t]*/g, ' ').replace(/[ \t]{2,}/g, ' ').trim();
}

function render(node, pageUrl) {
  if (node.tag === '#text') return node.text.replace(/\s+/g, ' ');
  if (isHidden(node)) return '';
  if (node.tag === 'br' || node.tag === 'hr') return '\n';
  if (node.tag === 'img') return node.attrs.alt ? ` ${node.attrs.alt.trim()} ` : '';
  const inner = node.children.map(child => render(child, pageUrl)).join('');
  if (node.tag === 'a') {
    const text = collapse(inner);
    const href = absolutize(node.attrs.href || '', pageUrl);
    if (!text) return '';
    if (!href) return text;
    return `[${text}](${href})`;
  }
  if (/^h[1-6]$/.test(node.tag)) {
    const text = collapse(inner);
    if (!text) return '';
    return `\n\n${'#'.repeat(Number(node.tag[1]))} ${text}\n\n`;
  }
  if (node.tag === 'li') {
    const text = collapse(inner);
    return text ? `\n- ${text}` : '';
  }
  if (node.tag === 'p' || node.tag === 'blockquote' || node.tag === 'figcaption' || node.tag === 'dt' || node.tag === 'dd' || node.tag === 'button' || node.tag === 'summary') {
    const text = collapse(inner);
    return text ? `\n\n${text}\n\n` : '';
  }
  if (node.tag === 'ul' || node.tag === 'ol') return `\n${inner}\n`;
  return inner;
}

/**
 * Visible text of an HTML document as Markdown. Skips scripts, styles,
 * and subtrees hidden with the `hidden` attribute or `display: none`
 * (the homepage keeps legacy blocks that way).
 */
export function htmlToMarkdown(html, {pageUrl}) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? collapse(decode(titleMatch[1].replace(/<[^>]+>/g, ''))) : '';
  const body = render(parseHtml(stripNonContent(html)), pageUrl)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const withTitle = /^#\s/m.test(body) || !title ? body : `# ${title}\n\n${body}`;
  return `${withTitle.trim()}\n`;
}
