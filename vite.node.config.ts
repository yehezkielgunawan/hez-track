import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [tailwindcss()],
  envDir: false,
  ssr: { noExternal: true },
  build: { ssr: 'src/node.ts', target: 'node26', outDir: 'dist/node' },
})
