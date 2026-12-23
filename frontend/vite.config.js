import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { fileURLToPath } from "url";
import { VitePWA } from "vite-plugin-pwa";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
        secure: false,
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script-defer",
      includeAssets: [
        "favicon.ico",
        "robots.txt",
        "sitemap.xml",
        "llms.txt",
        "og-image.jpg",
        ".well-known/ard.json",
      ],
      workbox: {
        navigateFallbackDenylist: [
          /^\/api/,
          /^\/~oauth/,
          /^\/auth/,
          /^\/\.well-known/,
          /^\/llms\.txt/,
          /^\/sitemap\.xml/,
          /^\/robots\.txt/,
        ],
        globPatterns: ["**/*.{js,mjs,css,html,ico,png,svg,webp,avif,woff2}"],
        globIgnores: ["**/pdf-*.js", "**/pdf.worker*.mjs"],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
      },
      manifest: {
        name: "Amrita Sai Interactive — CampusOrbit",
        short_name: "CampusOrbit",
        description:
          "A collaborative notes-sharing, exam paper archive, digital library, and career guidance platform for Amrita Sai Institute students.",
        theme_color: "#16833c",
        background_color: "#f8faf9",
        display: "standalone",
        orientation: "portrait-primary",
        scope: "/",
        start_url: "/",
        icons: [
          { src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    cssMinify: true,
    minify: "esbuild",
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          "query-vendor": ["@tanstack/react-query"],
          "pdf-vendor": ["pdfjs-dist"],
        },
      },
    },
  },
}));
