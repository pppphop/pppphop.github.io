'use strict';

async function readRoute(route, pathname) {
  const chunks = [];
  for await (const chunk of route.get(pathname)) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString('utf8');
}

// Quiz and restored reading pages bypass Fluid's templates. Give them the
// same counter as rendered posts, without loading the counter twice.
hexo.extend.filter.register('after_generate', async function enableStaticPageStatistics() {
  const statistics = this.theme.config.footer.statistics;
  if (!statistics.enable || statistics.source !== 'busuanzi') return;

  const scriptUrl = this.theme.config.static_prefix.busuanzi + 'busuanzi.pure.mini.js';
  const footer = `
  <div class="blog-visit-statistics" style="padding: 20px 16px; text-align: center; font-size: 14px; line-height: 2; color: var(--text-color, var(--muted, #718096));">
    <span id="busuanzi_container_page_pv" style="display: none; margin: 0 8px;">本页浏览量 <span id="busuanzi_value_page_pv"></span> 次</span>
    <span id="busuanzi_container_site_pv" style="display: none; margin: 0 8px;">总浏览量 <span id="busuanzi_value_site_pv"></span> 次</span>
    <span id="busuanzi_container_site_uv" style="display: none; margin: 0 8px;">访客数 <span id="busuanzi_value_site_uv"></span> 人次</span>
  </div>`;

  for (const pathname of this.route.list()) {
    if (!pathname.endsWith('.html') || pathname === '404.html') continue;
    let html = await readRoute(this.route, pathname);
    if (html.includes('id="busuanzi_value_site_pv"') || !html.includes('</body>')) continue;

    // The service uses the page URL in the Referer to distinguish pages.
    html = html.replace(/<meta\b[^>]*name=["']referrer["'][^>]*>\s*/gi, '');
    html = html.replace('</head>', '  <meta name="referrer" content="no-referrer-when-downgrade">\n</head>');
    html = html.includes('</footer>')
      ? html.replace('</footer>', `${footer}\n</footer>`)
      : html.replace('</body>', `${footer}\n</body>`);
    html = html.replace('</body>', `  <script defer src="${scriptUrl}"></script>\n</body>`);
    this.route.set(pathname, html);
  }
}, 20);
