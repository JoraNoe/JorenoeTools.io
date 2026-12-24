// 用法：在仓库根目录执行 node scripts/rss.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const SITE = process.env.SITE_URL || 'https://joranoe.github.io/JorenoeTools.io/';
const esc = s => String(s ?? '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
  .replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const items = JSON.parse(readFileSync('data/releases.json', 'utf8'))
  .filter(r => !r.draft && r.published_at)
  .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
  .slice(0, 20)
  .map(r => `<item>
<title>${esc(r.name || r.tag_name)}</title>
<link>${esc(r.html_url)}</link>
<guid>${esc(r.html_url)}</guid>
<pubDate>${new Date(r.published_at).toUTCString()}</pubDate>
<description>${esc((r.body || '').replace(/<!--[\s\S]*?-->/g, '').trim())}</description>
</item>`);

writeFileSync('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Jorenoe Tools</title>
<link>${esc(SITE)}</link>
<description>Jorenoe Tools 版本更新</description>
${items.join('\n')}
</channel></rss>
`);
console.log(`feed.xml：${items.length} 条`);
