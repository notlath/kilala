import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Host interface changes can interrupt even localhost module loads in Chromium.
// Keep both Playwright servers and the browsers on the same private loopback.
const namespace = ['--map-current-user', '--keep-caps', '--net']
const loopback = 'ip link set lo up'
const isolated = process.platform === 'linux' &&
  spawnSync('unshare', [...namespace, 'sh', '-c', loopback], { stdio: 'ignore' }).status === 0

console.log(isolated ? 'Browser tests use an isolated network.' : 'Browser tests use the host network (isolation unavailable).')
const args = [fileURLToPath(import.meta.resolve('@playwright/test/cli')), 'test', ...process.argv.slice(2)]
const result = isolated
  ? spawnSync('unshare', [...namespace, 'sh', '-c', `${loopback} && exec "$@"`, 'sh', process.execPath, ...args], { stdio: 'inherit' })
  : spawnSync(process.execPath, args, { stdio: 'inherit' })
process.exitCode = result.status ?? 1
