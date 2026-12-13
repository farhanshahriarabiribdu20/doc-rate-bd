// Builds the static guide pages: public/guide/index.html + one page per article, and api/_guideSlugs.js (for the sitemap).
// Run: node scripts/build-guides.mjs   (output is committed; no build step on the host needed)
import fs from 'node:fs';
import path from 'node:path';
import { GUIDES, UPDATED, UPDATED_ISO } from './guides-data.mjs';

const SITE = 'https://fosholnexa.com';
const out = path.resolve('public/guide');
fs.mkdirSync(out, { recursive: true });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const STYLE = `body{font-family:'Noto Sans Bengali',system-ui,sans-serif;max-width:760px;margin:0 auto;padding:20px 16px 48px;line-height:1.85;color:#222;font-size:17px}
h1{color:#1b5e20;font-size:26px;line-height:1.4;margin:.4em 0}h2{margin-top:30px;color:#2e7d32;font-size:21px}
nav{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:15px;border-bottom:1px solid #e0e0e0;padding-bottom:10px}nav a{color:#1b5e20;text-decoration:none;font-weight:600}
.meta{color:#666;font-size:14px}li{margin:6px 0}a{color:#1b5e20}.card{display:block;border:1px solid #dfe8df;border-radius:12px;padding:14px 16px;margin:12px 0;text-decoration:none;color:#222;background:#f8fcf8}
.card b{display:block;color:#1b5e20;font-size:18px;margin-bottom:4px}.card span{font-size:15px;color:#555}.note{background:#fff8e1;border-left:4px solid #f6ac17;padding:10px 14px;border-radius:8px;font-size:15px;margin-top:30px}
footer{margin-top:40px;border-top:1px solid #e0e0e0;padding-top:14px;font-size:14px;color:#666}`;
const NAV = `<nav><a href="/">হোম (আজকের দর)</a><a href="/guide/">পালন গাইড</a><a href="/about.html">আমাদের সম্পর্কে</a><a href="/contact.html">যোগাযোগ</a><a href="/privacy.html">গোপনীয়তা নীতি</a><a href="/terms.html">শর্তাবলী</a></nav>`;
const FOOT = `<footer>© ফসল নেক্সা (FosholNexa BD) · <a href="/">fosholnexa.com</a><br>এই লেখা সাধারণ তথ্যের জন্য। নির্দিষ্ট রোগ বা চিকিৎসার সিদ্ধান্তে স্থানীয় পশুচিকিৎসক বা প্রাণিসম্পদ অফিসের পরামর্শ নিন।</footer>`;
const head = (title, desc, url, extra = '') => `<!doctype html>
<html lang="bn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} – FosholNexa</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:type" content="article"><meta property="og:image" content="${SITE}/icon-512.png">
<link rel="stylesheet" href="/fonts/noto-sans-bengali.css">
<style>${STYLE}</style>
${extra}</head>
<body>
${NAV}
`;

const render = (block) => (typeof block === 'string' ? `<p>${block}</p>` : `<ul>${block.ul.map((x) => `<li>${x}</li>`).join('')}</ul>`);
const plain = (g) => g.sections.flatMap((s) => s[1]).filter((b) => typeof b === 'string').join(' ').replace(/<[^>]+>/g, '');

for (const g of GUIDES) {
  const url = `${SITE}/guide/${g.slug}.html`;
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.desc, inLanguage: 'bn', datePublished: UPDATED_ISO, dateModified: UPDATED_ISO, mainEntityOfPage: url,
    author: { '@type': 'Organization', name: 'FosholNexa BD' }, publisher: { '@type': 'Organization', name: 'FosholNexa BD', logo: { '@type': 'ImageObject', url: `${SITE}/icon-512.png` } } };
  const others = GUIDES.filter((x) => x.slug !== g.slug).slice(0, 4);
  const html = head(g.title, g.desc, url, `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n`) +
    `<article>
<p class="meta"><a href="/guide/">পালন গাইড</a> › ${esc(g.title)}</p>
<h1>${esc(g.title)}</h1>
<p class="meta">ফসল নেক্সা সম্পাদনা · হালনাগাদ: ${UPDATED}</p>
<p>${esc(g.desc)}</p>
${g.sections.map(([h, blocks]) => `<h2>${esc(h)}</h2>\n${blocks.map(render).join('\n')}`).join('\n')}
<div class="note">প্রতিদিনের বাচ্চা (DOC), রেডি মুরগি ও ডিমের দর দেখুন <a href="/">fosholnexa.com</a>-এ। খামারের হিসাব, ব্রেক-ইভেন ক্যালকুলেটর ও রোগ শনাক্তকরণ টুল পাবেন আমাদের অ্যাপ ও ওয়েবসাইটে।</div>
<h2>আরও পড়ুন</h2>
${others.map((o) => `<a class="card" href="/guide/${o.slug}.html"><b>${esc(o.title)}</b><span>${esc(o.desc)}</span></a>`).join('\n')}
</article>
${FOOT}
</body>
</html>
`;
  fs.writeFileSync(path.join(out, `${g.slug}.html`), html);
  console.log(g.slug, plain(g).length, 'chars');
}

const idx = head('মুরগি পালন গাইড ও খামার পরামর্শ', 'বাংলাদেশের পোল্ট্রি খামারিদের জন্য ব্রয়লার, লেয়ার, সোনালী পালন, রোগ, টিকা, FCR ও লাভ-ক্ষতি হিসাবের সহজ বাংলা গাইড।', `${SITE}/guide/`) +
  `<h1>মুরগি পালন গাইড ও খামার পরামর্শ</h1>
<p>ফসল নেক্সা বাংলাদেশের পোল্ট্রি খামারিদের জন্য সহজ বাংলায় পালনের গাইড, রোগ প্রতিরোধ ও খামারের হিসাব-নিকাশের লেখা প্রকাশ করে। নতুন খামারি থেকে অভিজ্ঞ খামারি, সবার কাজে লাগবে এমন লেখা এখানে পাবেন। প্রতিটি লেখা সাধারণ নির্দেশিকা; নির্দিষ্ট সমস্যায় স্থানীয় পশুচিকিৎসকের পরামর্শ নিন।</p>
${GUIDES.map((g) => `<a class="card" href="/guide/${g.slug}.html"><b>${esc(g.title)}</b><span>${esc(g.desc)}</span></a>`).join('\n')}
${FOOT}
</body>
</html>
`;
fs.writeFileSync(path.join(out, 'index.html'), idx);
fs.writeFileSync('api/_guideSlugs.js', `// Generated by scripts/build-guides.mjs: slugs of /guide/<slug>.html (used by the sitemap).\nexport const GUIDE_SLUGS = ${JSON.stringify(GUIDES.map((g) => g.slug))};\nexport const GUIDE_DATE = '${UPDATED_ISO}';\n`);
