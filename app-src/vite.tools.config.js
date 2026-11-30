// Second build step: the farmer app's tools page as ONE self-contained file, dist/app/tools.html
// (one file so the app can keep it for offline use and the Android app can carry it inside).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

const at = (p) => fileURLToPath(new URL(p, import.meta.url));

const singleFile = {
  name: 'single-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['index.html'];
    let html = String(page.source);
    for (const [name, item] of Object.entries(bundle)) {
      if (name === 'index.html') continue;
      const tag = new RegExp(`<(script|link)[^>]*(src|href)="[^"]*${name.replace(/\./g, '\\.')}"[^>]*>(</script>)?`);
      if (!tag.test(html)) this.error(`tools page: ${name} could not be inlined`);
      html = html.replace(tag, '');
      if (item.type === 'chunk') html = html.replace('</body>', () => `<script type="module">${item.code.replace(/<\/script/gi, '<\\/script')}</script>\n</body>`);
      else html = html.replace('</head>', () => `<style>${item.source}</style>\n</head>`);
      delete bundle[name];
    }
    delete bundle['index.html'];
    this.emitFile({ type: 'asset', fileName: 'tools.html', source: html });
  }
};

export default defineConfig({
  root: at('./tools'),
  base: '/app/',
  publicDir: false,
  plugins: [react(), tailwindcss(), singleFile],
  build: { outDir: at('../dist/app'), emptyOutDir: false, modulePreload: false, assetsInlineLimit: 100000000, cssCodeSplit: false }
});
