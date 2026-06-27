import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Custom dev middleware to rewrite '/' requests to serve 'index-child.html'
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

// Config for Child Portal (port 5174)
export default defineConfig({
  plugins: [
    react(),
    devHtmlRewrite('index-child.html')
  ],
  server: {
    port: 5174,
    open: true
  },
  build: {
    rollupOptions: {
      input: 'index-child.html'
    }
  }
})
