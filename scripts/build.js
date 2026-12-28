// Build an isolated, runnable copy. Keep the same Express server, versioned
// URLs and compression settings as the unbundled app.
const { readFileSync, writeFileSync, copyFileSync, readdirSync } = require('node:fs')
const { brotliCompressSync, gzipSync } = require('node:zlib')
const { resolve } = require('node:path')
async function buildApp() {
  const { build } = await import('vite')
  const html = readFileSync('public/index.html', 'utf8')
  const tags = /<script src="\/([\w.-]+\.js)\?v=__FIRULIS_REVISION__"><\/script>/g
  const scripts = [...html.matchAll(tags)].map((m) => m[1])
  if (!scripts.length || scripts.at(-1) !== 'app.js') throw Error('Unexpected page entry scripts')
  // The classic scripts share lexical bindings. Keep the same order as index.html.
  const entry = resolve('firulis-entry.mjs')
  const source = [
    "import './public/style.css'",
    ...scripts.map((file) => readFileSync('public/' + file, 'utf8')),
  ].join('\n;\n')
  await build({
    configFile: false,
    publicDir: false,
    define: { module: 'undefined' },
    plugins: [
      {
        name: 'firulis-entry',
        resolveId(id) {
          if (id === entry) return entry
        },
        load(id) {
          if (id === entry) return source
        },
      },
    ],
    build: {
      outDir: 'dist/public',
      emptyOutDir: true,
      target: 'safari16',
      cssCodeSplit: false,
      rolldownOptions: {
        input: entry,
        output: { format: 'iife', entryFileNames: 'bundle.js', assetFileNames: 'bundle[extname]' },
      },
    },
  })
  // Compress once per build. Keep representations outside the static directory.
  for (const file of ['bundle.css', 'bundle.js']) {
    const source = readFileSync('dist/public/' + file)
    writeFileSync('dist/' + file + '.br', brotliCompressSync(source))
    writeFileSync('dist/' + file + '.gz', gzipSync(source, { level: 9 }))
  }
  for (const file of readdirSync('public')) {
    if (file === 'index.html' || file === 'style.css' || scripts.includes(file)) continue
    copyFileSync('public/' + file, 'dist/public/' + file)
  }
  const page = html
    .replace('/style.css?', '/bundle.css?')
    .replace(tags, (_, file) =>
      file === 'app.js' ? '<script src="/bundle.js?v=__FIRULIS_REVISION__"></script>' : '',
    )
  writeFileSync('dist/public/index.html', page)
}
buildApp().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
