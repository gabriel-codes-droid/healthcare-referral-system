import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

// Change this (or set SITE_URL) when the site moves to its own domain.
const SITE_URL = (process.env.SITE_URL || 'https://healthcare-referral-syst-8e790.web.app').replace(/\/+$/, '');

const suffix = process.platform === 'win32' ? '.cmd' : '';
const prerenderDir = join('node_modules', '.sympra-prerender');

function run(name, ...args) {
  const executable = join('node_modules', '.bin', `${name}${suffix}`);
  const result = spawnSync(executable, args, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.error) {
    console.error(`Could not start ${name}: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('tsc', '--noEmit');
run('vite', 'build');
await build({ logLevel: 'warn', build: { ssr: 'src/prerender.tsx', outDir: prerenderDir, copyPublicDir: false } });

const { renderLanding } = await import(pathToFileURL(resolve(prerenderDir, 'prerender.js')).href);
const template = readFileSync('dist/index.html', 'utf8');

function seoTags({ path, title, description, index = true }) {
  if (!index) return `<title>${title}</title>\n    <meta name="robots" content="noindex" />`;
  const url = `${SITE_URL}${path}`;
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    '<meta property="og:type" content="website" />',
    '<meta property="og:site_name" content="Sympra" />',
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE_URL}/og-image.png" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />'
  ].join('\n    ');
}

function writePage(file, meta, { head = '', body = '' } = {}) {
  const seo = /<!--seo-->[\s\S]*?<!--\/seo-->/;
  const root = '<div id="root"></div>';
  if (!seo.test(template) || !template.includes(root)) {
    console.error('index.html no longer contains the markers the build needs.');
    process.exit(1);
  }
  const html = template
    .replace(/\s*<!-- scripts\/build\.mjs[^>]*-->/, '')
    .replace(seo, () => seoTags(meta) + head)
    .replace(root, () => `<div id="root">${body}</div>`);
  writeFileSync(join('dist', file), html);
}

const siteName = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sympra', alternateName: 'Sympra Healthcare', url: `${SITE_URL}/` });

writePage(
  'index.html',
  {
    path: '/',
    title: 'Sympra | Patient referral software for clinics and hospitals',
    description: 'Send, track and close patient referrals between clinics, hospitals and laboratories. Sympra keeps referral status, appointments and lab results in one place.'
  },
  {
    head: `\n    <script type="application/ld+json">${siteName}</script>`,
    body: renderLanding().replace('class="landing"', 'class="landing" data-prerendered')
  }
);
writePage('login.html', {
  path: '/login',
  title: 'Sign in | Sympra',
  description: 'Sign in to Sympra to manage patient referrals, appointments and lab requests for your organization.'
});
writePage('register.html', {
  path: '/register',
  title: 'Create an account | Sympra',
  description: 'Register your clinic, hospital or laboratory with Sympra and start sending and receiving patient referrals.'
});
// Every other URL is a signed-in page and must stay out of search results.
writePage('app.html', { title: 'Sympra', index: false });

writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/login', '/register'].map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`).join('\n')}\n</urlset>\n`
);
// Signed-in pages are not disallowed here: crawlers must be able to fetch them to see "noindex".
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
rmSync(prerenderDir, { recursive: true, force: true });
console.log(`Prerendered landing page and wrote SEO files for ${SITE_URL}`);
