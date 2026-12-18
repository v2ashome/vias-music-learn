import { describe, expect, it } from 'vitest';
import { renderMarkdown } from '../src/lib/markdown.js';

describe('renderMarkdown : sécurité', () => {
  it('échappe le HTML', () => {
    const html = renderMarkdown('<img src=x onerror=alert(1)> <script>alert(1)</script>');
    expect(html).not.toMatch(/<img|<script/);
    expect(html).toContain('&lt;script&gt;');
  });
  it('ne crée pas de lien javascript:', () => {
    expect(renderMarkdown('[clic](javascript:alert(1))')).not.toContain('<a');
  });
  it('échappe le contenu des tablatures et des tableaux', () => {
    expect(renderMarkdown('```\n<b>e|--0--</b>\n```')).toContain('&lt;b&gt;');
    expect(renderMarkdown('| a | <i>b</i> |')).not.toContain('<i>');
  });
  it("n'autorise pas de sortie d'attribut dans un lien", () => {
    const html = renderMarkdown('[x](https://a.fr/"onmouseover="alert(1))');
    expect(html).not.toMatch(/"onmouseover=/);
  });
});

describe('renderMarkdown : mise en forme', () => {
  it('titres, gras, italique, code', () => {
    expect(renderMarkdown('## Bilan')).toBe('<h3>Bilan</h3>');
    expect(renderMarkdown('**Ressenti :** *bien* `Lam`')).toBe(
      '<p><strong>Ressenti :</strong> <em>bien</em> <code>Lam</code></p>',
    );
  });
  it('tablature dans un bloc préformaté', () => {
    expect(renderMarkdown('```\ne|--0--|\nB|--1--|\n```')).toBe('<pre class="tab">e|--0--|\nB|--1--|</pre>');
  });
  it('listes et tableaux', () => {
    expect(renderMarkdown('- a\n- b')).toBe('<ul>\n<li>a</li>\n<li>b</li>\n</ul>');
    expect(renderMarkdown('1. a\n2. b')).toBe('<ol>\n<li>a</li>\n<li>b</li>\n</ol>');
    expect(renderMarkdown('| A | B |\n|---|---|\n| 1 | 2 |')).toBe(
      '<div class="table"><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table></div>',
    );
  });
  it('lien https et paragraphe sur plusieurs lignes', () => {
    expect(renderMarkdown('voir [Musicnotes](https://musicnotes.com)\nsuite')).toBe(
      '<p>voir <a href="https://musicnotes.com" target="_blank" rel="noopener">Musicnotes</a> suite</p>',
    );
  });
  it('texte vide', () => {
    expect(renderMarkdown('')).toBe('');
    expect(renderMarkdown(null)).toBe('');
  });
});
