import { createServer } from 'vite'
import { headHtml, publicPaths } from '../src/seo.js'

// Use the same page components and hashed assets as the interactive app.
// The normal client entry replaces this initial markup when JS loads.
export default function prerender() {
  return {
    name: 'swarhub-public-html',
    apply: 'build',
    enforce: 'post',
    async generateBundle(_, bundle) {
      const server = await createServer({
        configFile: false, envDir: false, appType: 'custom',
        server: { middlewareMode: true, hmr: false, watch: null },
        optimizeDeps: { noDiscovery: true },
      })
      try {
        const { render } = await server.ssrLoadModule('/seo/render.jsx')
        const template = bundle['index.html'].source
        const html = (path, content = '') => template
          .replace('</head>', () => `${headHtml(path)}\n  </head>`)
          .replace('<div id="root"></div>', () => `<div id="root">${content}</div>`)
        for (const path of publicPaths) {
          const source = html(path, render(path))
          if (!source.includes('<h1')) throw new Error(`Missing public content for ${path}`)
          if (path === '/') bundle['index.html'].source = source
          else this.emitFile({ type: 'asset', fileName: `${path.slice(1)}.html`, source })
        }
        this.emitFile({ type: 'asset', fileName: 'workspace.html', source: html('/workspace') })
      } finally {
        await server.close()
      }
    },
  }
}
