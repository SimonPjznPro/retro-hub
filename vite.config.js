import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { qrcode } from 'vite-plugin-qrcode';

// En build : servi depuis https://<user>.github.io/retro-hub/ ; en dev : racine.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/retro-hub/' : '/',
  // Date du build, affichée dans le hub : permet de vérifier qu'une mise à jour est arrivée.
  define: { __BUILD__: JSON.stringify(new Date().toISOString()) },
  // host: true = accessible depuis le téléphone sur le même Wi-Fi
  server: { host: true },
  preview: { host: true },
  plugins: [
    qrcode(), // affiche un QR code de l'URL réseau dans le terminal
    VitePWA({
      registerType: 'autoUpdate',
      // Génère les PNG (192, 512, maskable, apple-touch-icon) depuis le SVG et les injecte.
      pwaAssets: { image: 'public/icon.svg' },
      manifest: {
        name: 'Retro Hub',
        lang: 'fr',
        short_name: 'Retro Hub',
        description: 'Des remakes de vieux jeux mobiles, hors ligne.',
        display: 'standalone',
        // L'orientation est gérée par jeu (overlay « tournez l'écran »), le manifest est global.
        orientation: 'any',
        background_color: '#16161d',
        theme_color: '#16161d',
      },
      workbox: {
        // Tout précacher : les jeux doivent tourner 100 % hors ligne.
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,ico,webmanifest,woff2}'],
      },
    }),
  ],
}));
