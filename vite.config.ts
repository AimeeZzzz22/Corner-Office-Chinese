import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// base './' so the built demo works from any folder or host.
// VITE_LANG=zh builds the Chinese site (see src/lang.ts); the page's lang and title follow it.
const zh = process.env.VITE_LANG === 'zh';
// the build date shows in Settings, so testers' feedback says which version they played
const built = new Date().toISOString().slice(0, 10);
export default defineConfig({
  base: './',
  define: { __BUILD__: JSON.stringify(built) },
  plugins: [react(), { name: 'lang', transformIndexHtml: (html) => (zh ? html.replace('<html lang="en">', '<html lang="zh-CN">').replace('<title>Corner Office</title>', '<title>角落办公室</title>') : html) }],
});
