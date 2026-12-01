import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    svgr({
      svgrOptions: {
        icon: true,
        // This will transform your SVG to a React component
        exportType: "named",
        namedExport: "ReactComponent",
      },
    }),
  ],
  server: {
    port: 5173,
    strictPort: false, // false = incrémente si occupé (comportement actuel), true = erreur si occupé
    // Les appels /api passent par ce serveur : un téléphone du même réseau atteint ainsi le backend du PC
    proxy: {
      // xfwd : le backend distingue les visiteurs (limite d'envoi du formulaire de contact)
      "/api": { target: "http://127.0.0.1:8000", changeOrigin: true, xfwd: true },
    },
  },
  // Version compilée, utilisée derrière le tunnel HTTPS (reprend le proxy /api ci-dessus).
  // Ne jamais exposer le serveur de développement sur Internet.
  preview: {
    port: 4173,
    strictPort: true,
    allowedHosts: [".ngrok-free.app", ".ngrok-free.dev", ".ngrok.app"],
  },
});
