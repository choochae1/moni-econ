import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** 토스 SDK 파일을 피클용으로 바꾸고, JS·CSS 를 HTML 한 파일에 넣어요 */
const pickle: Plugin = {
  name: 'pickle-single-file',
  enforce: 'pre',
  resolveId: (id) => (id === './platform.ts' ? fileURLToPath(new URL('./src/platform.pickle.ts', import.meta.url)) : null),
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const html = bundle['index.html']
      if (html?.type !== 'asset') throw new Error('index.html 이 없어요')
      let page = String(html.source)
      let js = ''
      let css = ''
      for (const [name, f] of Object.entries(bundle)) {
        if (name === 'index.html') continue
        if (f.type === 'chunk') js += f.code
        else if (name.endsWith('.css')) css += String(f.source)
        else throw new Error(`한 파일에 넣지 못했어요: ${name}`)
        delete bundle[name]
      }
      page = page.replace(/\s*<script[^>]*src=[^>]*><\/script>/g, '').replace(/\s*<link[^>]*rel="(stylesheet|modulepreload)"[^>]*>/g, '')
      page = page.replace('</head>', () => `  <style>${css}</style>\n  </head>`)
      page = page.replace('</body>', () => `  <script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>\n  </body>`)
      delete bundle['index.html']
      this.emitFile({ type: 'asset', fileName: 'moni-pickle.html', source: page })
    },
  },
}

export default defineConfig({
  base: './',
  plugins: [pickle, react()],
  build: { outDir: 'pickle', emptyOutDir: false, modulePreload: false },
})
