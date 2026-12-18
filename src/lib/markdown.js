// Rendu Markdown minimal et sûr (le texte est échappé avant mise en forme).

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

export function renderMarkdown(md) {
  const lines = (md || '').replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  let list = null;
  const closeList = () => {
    if (list) {
      out.push(`</${list}>`);
      list = null;
    }
  };
  while (i < lines.length) {
    const l = lines[i];
    if (l.startsWith('```')) {
      closeList();
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
      out.push(`<pre class="tab">${esc(buf.join('\n'))}</pre>`);
      i++;
      continue;
    }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) {
      closeList();
      const n = Math.min(m[1].length + 1, 5);
      out.push(`<h${n}>${inline(m[2])}</h${n}>`);
    } else if ((m = l.match(/^\s*[-*]\s+(.*)$/))) {
      if (list !== 'ul') {
        closeList();
        out.push('<ul>');
        list = 'ul';
      }
      out.push(`<li>${inline(m[1])}</li>`);
    } else if ((m = l.match(/^\s*\d+\.\s+(.*)$/))) {
      if (list !== 'ol') {
        closeList();
        out.push('<ol>');
        list = 'ol';
      }
      out.push(`<li>${inline(m[1])}</li>`);
    } else if (/^\s*\|/.test(l)) {
      closeList();
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) =>
        r
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => inline(c.trim()));
      const body = rows.filter((r) => !/^\s*\|[\s:|-]+\|\s*$/.test(r));
      out.push(
        '<div class="table"><table>' +
          body
            .map(
              (r, k) =>
                `<tr>${cells(r)
                  .map((c) => (k === 0 ? `<th>${c}</th>` : `<td>${c}</td>`))
                  .join('')}</tr>`,
            )
            .join('') +
          '</table></div>',
      );
      continue;
    } else if (/^---+$/.test(l.trim())) {
      closeList();
      out.push('<hr>');
    } else if (l.trim() === '') {
      closeList();
    } else {
      closeList();
      const buf = [l];
      while (
        i + 1 < lines.length &&
        lines[i + 1].trim() &&
        !/^(#|```|\s*[-*]\s|\s*\d+\.\s|\s*\||---)/.test(lines[i + 1])
      )
        buf.push(lines[++i]);
      out.push(`<p>${inline(buf.join(' '))}</p>`);
    }
    i++;
  }
  closeList();
  return out.join('\n');
}
