import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Custom dev middleware to rewrite '/' requests to serve 'index-parent.html'
const devHtmlRewrite = (htmlFile) => ({
  name: 'dev-html-rewrite',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url === '/' || req.url === '/index.html') {
        req.url = `/${htmlFile}`;
      }
      next();
    });
  }
});

// Config for Parent Portal (port 5173)
export default defineConfig({
  plugins: [
    react(),
    devHtmlRewrite('index-parent.html')
  ],
  server: {
    port: 5173,
    open: true
  },
  build: {
    rollupOptions: {
      input: 'index-parent.html'
    }
  }
})
