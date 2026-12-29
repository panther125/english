import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const ttsProxy = {
  target: 'https://fanyi.baidu.com',
  changeOrigin: true,
  rewrite: (path: string) => path.replace(/^\/api\/tts/, '/gettts'),
  headers: {
    Referer: 'https://fanyi.baidu.com/',
    'User-Agent': 'Mozilla/5.0',
  },
}

export default defineConfig({
  plugins: [react()],
  base: '/julebu/',
  server: {
    host: '0.0.0.0', // 强制监听所有网卡
    port: 5173,      // 固定端口
    strictPort: true, // 如果端口被占用则报错，不自动跳端口
    watch: {
      // Chromium 调试配置目录会持续锁定 Cookies 等文件，忽略避免文件监听报 EBUSY。
      ignored: ['**/.cdp-profile*', '**/.cdp-profile*/**'],
    },
    proxy: {
      '/api/tts': ttsProxy,
    },
  },
  preview: {
    proxy: {
      '/api/tts': ttsProxy,
    },
  },
})
