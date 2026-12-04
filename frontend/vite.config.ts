import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'

export default defineConfig(({ command }) => {
  const pfx = process.env.VK_DEV_HTTPS_PFX

  return {
    plugins: [react(), tailwindcss()],
    server: command === 'serve' && pfx ? {
      host: '127.0.0.1',
      port: 443,
      strictPort: true,
      allowedHosts: ['smm.local.test'],
      https: { pfx: readFileSync(pfx), passphrase: process.env.VK_DEV_HTTPS_PASSPHRASE },
      headers: { 'Referrer-Policy': 'strict-origin' },
      proxy: {
        '/api': {
          target: process.env.VITE_DEV_API_TARGET ?? 'http://127.0.0.1:3000',
          rewrite: path => path.replace(/^\/api(?=\/|$)/, ''),
        },
      },
    } : undefined,
  }
})
