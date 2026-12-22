import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages는 /grouping-portal-demo/ 하위 경로로 서비스된다. 로컬 개발은 루트를 쓴다.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/grouping-portal-demo/' : '/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
}))
