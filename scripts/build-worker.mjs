import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'

const files = await readdir('dist', { recursive: true, withFileTypes: true })
const assets = files.filter(file => file.isFile()).map(file =>
  file.parentPath.slice('dist'.length).replaceAll('\\', '/') + '/' + file.name).sort()
const shell = await Promise.all(assets.map(async url => ({
  url,
  integrity: 'sha256-' + createHash('sha256').update(await readFile('dist' + url)).digest('base64'),
})))
const worker = await readFile('scripts/worker.js', 'utf8')
const manifest = JSON.stringify(shell)
const version = createHash('sha256').update(manifest).update(worker).digest('hex')
await writeFile('dist/sw.js', `const shell = ${manifest}\nconst version = "${version}"\n${worker}`)
