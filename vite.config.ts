import { Readable } from 'node:stream'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), {
    name: 'local-plan-worker',
    configureServer(server) {
      server.middlewares.use('/api/plan', async (req, res) => {
        const controller = new AbortController()
        res.on('close', () => controller.abort())
        try {
          const { default: worker } = await server.ssrLoadModule('/src/plans/worker.ts')
          const env = process.env.KILALA_FAKE_AI === '1'
            ? (await server.ssrLoadModule('/tests/plan-fixture.ts')).fakeEnvironment : {}
          const init = {
            method: req.method, headers: new Headers(req.headers as Record<string, string>),
            signal: controller.signal, duplex: 'half' as const,
            body: req.method === 'POST' ? Readable.toWeb(req) : undefined,
          }
          const request = new Request(`http://${req.headers.host}${req.originalUrl}`, init)
          const result: Response = await worker.fetch(request, env)
          res.writeHead(result.status, Object.fromEntries(result.headers))
          res.end(await result.text())
        } catch {
          res.writeHead(500, { 'Cache-Control': 'no-store' })
          res.end()
        }
      })
    },
  }],
})
