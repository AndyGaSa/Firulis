// Classic scripts share a global scope. Check it in page order, without
// ignoring unused functions or missing references between files.
const { readFileSync, mkdtempSync, writeFileSync, rmSync, readdirSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { spawnSync } = require('node:child_process')
const html = readFileSync('public/index.html', 'utf8')
const scripts = [...html.matchAll(/<script\b[^>]*\bsrc=["']\/([\w.-]+\.js)\b/g)].map((m) => m[1])
if (!scripts.length) throw Error('No browser scripts found in index.html')
const other = readdirSync('public').filter((file) => file.endsWith('.js') && !scripts.includes(file))
const dir = mkdtempSync(join(tmpdir(), 'firulis-'))
try {
  const browser = join(dir, 'browser.js')
  const files = []
  let source = ''
  for (const file of scripts) {
    files.unshift({ file, first: source.split('\n').length })
    source += readFileSync('public/' + file, 'utf8') + '\n;\n'
  }
  writeFileSync(browser, source)
  const result = spawnSync(
    'oxlint',
    [
      '-c',
      '.oxlintrc.json',
      '--deny-warnings',
      '--format=agent',
      ...readdirSync('.').filter((f) => f.endsWith('.js')),
      'scripts',
      ...other.map((f) => 'public/' + f),
      browser,
    ],
    { encoding: 'utf8' },
  )
  if (result.error) throw result.error
  // Point editors to the actual source, not the temporary combined script.
  for (const output of [result.stdout, result.stderr]) {
    process.stderr.write(
      output.replaceAll(browser + ':', 'browser.js:').replace(/browser\.js:(\d+):/g, (_, line) => {
        const { file, first } = files.find((entry) => entry.first <= Number(line))
        return 'public/' + file + ':' + (Number(line) - first + 1) + ':'
      }),
    )
  }
  process.exitCode = result.status ?? 1
} finally {
  rmSync(dir, { recursive: true, force: true })
}
