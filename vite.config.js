import { defineConfig } from 'vite'

// The built board can be opened directly from disk or served from any subdirectory.
// Keep Vite's normal dev server and link handling during development.
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 150000 },
  plugins: [
    {
      name: 'local-board',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const file = bundle['index.html']
        let html = String(file.source)
        for (const [name, item] of Object.entries(bundle)) {
          const script = item.type === 'chunk' && item.isEntry
          const css = name.endsWith('.css')
          if (!script && !css) continue
          const tag = script
            ? /<script type="module"[^>]* src="([^"]+)"[^>]*><\/script>/
            : /<link rel="stylesheet"[^>]* href="([^"]+)"[^>]*>/
          const match = html.match(tag)
          if (!match || !match[1].endsWith(name)) throw Error('Unexpected Vite entry ' + name)
          const content = script
            ? '<script type="module">' + item.code.replace(/<\/script/gi, '<\\/script') + '</script>'
            : '<style>' + item.source + '</style>'
          html = html.replace(tag, () => content)
          delete bundle[name]
        }
        file.source = html
      },
    },
  ],
})
