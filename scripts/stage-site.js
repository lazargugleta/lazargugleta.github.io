/**
 * Stages only public site files into _site for GitHub Pages deployment.
 * Strictly excludes legacy application sources (portfolio/), dev tools, and git artifacts.
 */
const fs = require('fs');
const path = require('path');

const targetDir = path.resolve(__dirname, '..', '_site');

// Clean and recreate _site directory
if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
}
fs.mkdirSync(targetDir, { recursive: true });

const filesToCopy = [
    'index.html',
    'blog.html',
    'wishlist-shops.html',
    'stremio-skip-intro.html',
    '404.html',
    'apple-touch-icon.png',
    'favicon-16x16.png',
    'favicon-32x32.png',
    'favicon.ico',
    'favicon.svg',
    'site.webmanifest',
    'robots.txt',
    'sitemap.xml',
    // Netlify-only config for the lazargugleta.com mirror; ignored by GitHub Pages
    '_headers',
    '_redirects'
];

const dirsToCopy = [
    'css',
    'js',
    'src'
];

function copyFile(relPath) {
    const srcPath = path.resolve(__dirname, '..', relPath);
    const destPath = path.resolve(targetDir, relPath);
    if (fs.existsSync(srcPath)) {
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.copyFileSync(srcPath, destPath);
    }
}

function copyDir(relDir) {
    const srcDir = path.resolve(__dirname, '..', relDir);
    const destDir = path.resolve(targetDir, relDir);
    if (!fs.existsSync(srcDir)) return;

    fs.mkdirSync(destDir, { recursive: true });
    const entries = fs.readdirSync(srcDir, { withFileTypes: true });

    for (const entry of entries) {
        const srcEntry = path.join(srcDir, entry.name);
        const destEntry = path.join(destDir, entry.name);

        if (entry.isDirectory()) {
            copyDir(path.join(relDir, entry.name));
        } else if (entry.isFile()) {
            fs.copyFileSync(srcEntry, destEntry);
        }
    }
}

filesToCopy.forEach(copyFile);
dirsToCopy.forEach(copyDir);

const repoRoot = path.resolve(__dirname, '..');
const SITE = 'https://www.lazargugleta.com';

// Build _site/feed.xml (RSS 2.0) from the blog.html cards.
const decode = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&(amp|lt|gt|quot|bull|ldquo|rdquo|lsquo|rsquo|ndash|mdash|rarr|hellip|nbsp);/g, (_, e) => ({
        amp: '&', lt: '<', gt: '>', quot: '"', bull: '•', ldquo: '“', rdquo: '”', lsquo: '‘',
        rsquo: '’', ndash: '–', mdash: '—', rarr: '→', hellip: '…', nbsp: ' '
    })[e]);
const xml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const blogHtml = fs.readFileSync(path.join(repoRoot, 'blog.html'), 'utf8');
const items = [...blogHtml.matchAll(/<a class="blog-card"[^>]*>[\s\S]*?<\/a>/g)].map(([card]) => {
    const attr = name => (card.match(new RegExp(`${name}="([^"]*)"`)) || [])[1];
    const title = (card.match(/<h2 class="blog-card-title">([\s\S]*?)<\/h2>/) || [])[1];
    const desc = (card.match(/<div class="blog-card-desc">([\s\S]*?)<\/div>/) || [])[1] || '';
    const date = attr('datetime') || attr('data-date');
    if (!title || !attr('href') || !/^\d{4}-\d{2}(-\d{2})?$/.test(date || '')) {
        throw new Error(`feed: malformed blog card (index ${attr('data-index')})`);
    }
    return { title: decode(title), link: new URL(decode(attr('href')), SITE).href, desc: decode(desc), date, index: +attr('data-index') };
}).sort((a, b) => b.date.localeCompare(a.date) || b.index - a.index);
const pubDate = date => new Date(date).toUTCString().replace('GMT', '+0000');
const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>Lazar Gugleta - Blog</title>
<link>${SITE}/blog.html</link>
<description>Articles and tutorials on data systems, AI tooling, web scraping, and Python.</description>
<language>en</language>
<atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>
<lastBuildDate>${pubDate(items[0].date)}</lastBuildDate>
${items.map(i => `<item>
<title>${xml(i.title)}</title>
<link>${xml(i.link)}</link>
<guid isPermaLink="true">${xml(i.link)}</guid>
<pubDate>${pubDate(i.date)}</pubDate>
<description>${xml(i.desc)}</description>
</item>`).join('\n')}
</channel>
</rss>
`;
fs.writeFileSync(path.join(targetDir, 'feed.xml'), feed);
console.log(`Feed: ${items.length} items`);

// Stamp sitemap <lastmod> with each page's last commit date (kept as-is in shallow clones, where git dates are wrong).
const git = args => require('child_process').execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8' }).trim();
let shallow = true;
try { shallow = git(['rev-parse', '--is-shallow-repository']) !== 'false'; } catch { /* no git: keep dates */ }
const sitemapPath = path.join(targetDir, 'sitemap.xml');
const pageFor = { [`${SITE}/`]: 'index.html', [`${SITE}/blog.html`]: 'blog.html', [`${SITE}/wishlist-shops`]: 'wishlist-shops.html', [`${SITE}/stremio-skip-intro`]: 'stremio-skip-intro.html' };
if (shallow) {
    console.log('Sitemap: lastmod kept (shallow or no git history)');
} else {
    const sitemap = fs.readFileSync(sitemapPath, 'utf8').replace(
        /(<loc>([^<]+)<\/loc>\s*<lastmod>)([^<]+)(<\/lastmod>)/g,
        (m, pre, loc, old, post) => {
            let date = '';
            try { date = pageFor[loc] ? git(['log', '-1', '--format=%cs', '--', pageFor[loc]]) : ''; } catch { /* keep */ }
            return pre + (/^\d{4}-\d{2}-\d{2}$/.test(date) ? date : old) + post;
        });
    fs.writeFileSync(sitemapPath, sitemap);
    console.log('Sitemap: lastmod stamped from git');
}

function getDirStats(dir) {
    let count = 0;
    let totalBytes = 0;

    function walk(d) {
        const entries = fs.readdirSync(d, { withFileTypes: true });
        for (const entry of entries) {
            const p = path.join(d, entry.name);
            if (entry.isDirectory()) {
                walk(p);
            } else if (entry.isFile()) {
                count++;
                totalBytes += fs.statSync(p).size;
            }
        }
    }

    walk(dir);
    return { count, totalBytes };
}

const stats = getDirStats(targetDir);
console.log(`Public site staged to: ${targetDir}`);
console.log(`Total files staged: ${stats.count}`);
console.log(`Total staged size: ${(stats.totalBytes / 1024).toFixed(1)} KB`);
