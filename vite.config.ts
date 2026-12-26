import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const commit = (process.env.GITHUB_SHA ?? process.env.VITE_COMMIT_SHA ?? '').trim()
const builtAt = new Date().toISOString()
const buildId = `${commit ? commit.slice(0, 12) : 'local'}-${Date.now().toString(36)}`
const versionInfo = {
  version: buildId,
  buildId,
  commit: commit || null,
  builtAt,
}

// Emit an unhashed version.json next to the content-hashed Vite bundles. The
// running app fetches this file with cache disabled to detect new deployments.
function versionManifest(): Plugin {
  return {
    name: 'petnexa-version-manifest',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: `${JSON.stringify(versionInfo, null, 2)}\n`,
      })
    },
  }
}

export default defineConfig({
  base: '/Petnexa-s-Joe/',
  plugins: [react(), versionManifest()],
  define: {
    __APP_BUILD_ID__: JSON.stringify(buildId),
  },
})
