import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { createReadStream, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

// WebGazer's MediaPipe runtime must be served locally, including in production builds.
function gazeAssets() {
  const directory = join(process.cwd(), 'node_modules/webgazer/dist/mediapipe/face_mesh')
  const files = readdirSync(directory).filter(name => /\.(js|wasm|data|binarypb)$/.test(name))
  const original = readFileSync(join(process.cwd(), 'node_modules/webgazer/dist/webgazer.js'), 'utf8')
  const condition = '"localhost"!==window.location.hostname&&window.chrome&&alert('
  if (!original.includes(condition)) throw new Error('Revisar advertencia de origen seguro de WebGazer al actualizar la dependencia')
  // 127.0.0.1 is a secure local context; WebGazer only recognizes localhost.
  const runtime = original.replace(condition, '"localhost"!==window.location.hostname&&"127.0.0.1"!==window.location.hostname&&window.chrome&&alert(')
  return {
    name: 'vozpropia-gaze-assets',
    configureServer(server) {
      server.middlewares.use('/webgazer-runtime.js', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript')
        res.end(runtime)
      })
      server.middlewares.use('/mediapipe/face_mesh', (req, res, next) => {
        const name = (req.url || '').split('?')[0].replace(/^\//, '')
        if (!files.includes(name)) return next()
        res.setHeader('Content-Type', name.endsWith('.wasm') ? 'application/wasm' : name.endsWith('.js') ? 'application/javascript' : 'application/octet-stream')
        createReadStream(join(directory, name)).on('error', next).pipe(res)
      })
    },
    generateBundle() {
      for (const name of files) this.emitFile({ type: 'asset', fileName: `mediapipe/face_mesh/${name}`, source: readFileSync(join(directory, name)) })
      this.emitFile({ type: 'asset', fileName: 'webgazer-runtime.js', source: runtime })
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), gazeAssets()],
  server: { proxy: { '/api/sugerencias': 'http://127.0.0.1:8787' } },
})
