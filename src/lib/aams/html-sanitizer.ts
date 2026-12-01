const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'sub',
  'sup',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'blockquote',
  'pre',
  'code',
  'span',
  'div',
  'hr',
  'a',
  'img'
]);

const DROP_WITH_CONTENT_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
  'noscript',
  'template',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'link',
  'meta',
  'base'
]);

const SAFE_URL_RE = /^(?:https?:|mailto:)/i;
const SAFE_IMG_DATA_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i;

export function escapeHtml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeDocxHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return escapeHtml(rawHtml);
  }

  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');

  const cleanNode = (node: Node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as Element;
        const tag = el.tagName.toLowerCase();

        if (DROP_WITH_CONTENT_TAGS.has(tag)) {
          el.remove();
          continue;
        }

        if (!ALLOWED_TAGS.has(tag)) {
          // Unwrap unknown tags while keeping safe text/children
          cleanNode(el);
          while (el.firstChild) {
            node.insertBefore(el.firstChild, el);
          }
          el.remove();
          continue;
        }

        let hasValidHref = false;
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          const val = attr.value.trim();

          if (name.startsWith('on') || name === 'style' || name === 'srcdoc') {
            el.removeAttribute(attr.name);
            continue;
          }

          if (tag === 'a' && name === 'href') {
            if (!SAFE_URL_RE.test(val)) {
              el.removeAttribute(attr.name);
            } else {
              hasValidHref = true;
            }
            continue;
          }

          if (tag === 'img' && name === 'src') {
            if (!SAFE_URL_RE.test(val) && !SAFE_IMG_DATA_RE.test(val)) {
              el.removeAttribute(attr.name);
            }
            continue;
          }

          if ((tag === 'td' || tag === 'th') && (name === 'colspan' || name === 'rowspan')) {
            if (!/^\d+$/.test(val)) el.removeAttribute(attr.name);
            continue;
          }

          if (name !== 'alt' && name !== 'title' && name !== 'dir') {
            el.removeAttribute(attr.name);
          }
        }
        if (tag === 'a' && hasValidHref) {
          el.setAttribute('rel', 'noopener noreferrer');
          el.setAttribute('target', '_blank');
        }

        cleanNode(el);
      } else if (child.nodeType === Node.COMMENT_NODE) {
        child.remove();
      }
    }
  };

  cleanNode(doc.body);
  return doc.body.innerHTML;
}

export function extractPlainTextFromHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return rawHtml.replace(/<[^>]+>/g, ' ').trim();
  }
  const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
  return doc.body.textContent || '';
}
