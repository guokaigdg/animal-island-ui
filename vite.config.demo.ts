import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThemeScript } from './src/theme/ThemeScript';
import { themePreferences } from './demo/themePreferences';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    base: '/animal-island-ui/',
    plugins: [
        react(),
        {
            name: 'demo-theme',
            transformIndexHtml(html) {
                const script = renderToStaticMarkup(createElement(ThemeScript, themePreferences));
                return html.replace('</head>', script + '</head>');
            },
        },
    ],
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src'),
        },
    },
    css: {
        modules: {
            generateScopedName: 'animal-[local]-[hash:base64:5]',
            localsConvention: 'camelCase',
        },
        preprocessorOptions: {
            less: {
                javascriptEnabled: true,
                additionalData: `@import "${resolve(__dirname, 'src/styles/variables.less')}";`,
            },
        },
    },
    build: {
        outDir: 'demo-dist',
        rollupOptions: {
            output: {
                manualChunks: {
                    vendor: ['react', 'react-dom'],
                },
            },
        },
        assetsInlineLimit: 4096,
    },
});
