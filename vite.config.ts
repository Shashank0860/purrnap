import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// Use the repository subpath for production while keeping Vite dev at `/`.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/purrnap/' : '/',
  plugins: [react(), tailwindcss()],
}))
