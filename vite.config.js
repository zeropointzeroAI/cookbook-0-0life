import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages 地址是 https://zeropointzeroai.github.io/cookbook-0-0life/
// 以后换成自己的域名或 Cloudflare Pages 时，把 base 改成 '/'
export default defineConfig({
  base: process.env.BASE_PATH ?? '/cookbook-0-0life/',
  plugins: [react(), tailwindcss()],
})
