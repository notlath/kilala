import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Host interface changes can interrupt even localhost module loads in Chromium.
// Keep both Playwright servers and the browsers on the same private loopback.
const namespace = ['--map-current-user', '--keep-caps', '--net']
const loopback = 'ip link set lo up'
const isolated = process.platform === 'linux' &&
  spawnSync('unshare', [...namespace, 'sh', '-c', loopback], { stdio: 'ignore' }).status === 0

console.log(isolated ? 'Browser tests use an isolated network.' : 'Browser tests use the host network (isolation unavailable).')
const args = [fileURLToPath(import.meta.resolve('@playwright/test/cli')), 'test', ...process.argv.slice(2)]
const child = isolated
  ? spawn('unshare', [...namespace, 'sh', '-c', `${loopback} && exec "$@"`, 'sh', process.execPath, ...args], { stdio: 'inherit' })
  : spawn(process.execPath, args, { stdio: 'inherit' })

// Playwright tears down its workers and servers on SIGINT, but not SIGTERM.
function interrupt() {
  process.exitCode = 130
  child.kill('SIGINT')
}
process.on('SIGINT', interrupt)
process.on('SIGTERM', interrupt)
child.on('exit', code => { process.exitCode ??= code ?? 1 })
