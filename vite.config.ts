import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import type {IncomingMessage, ServerResponse} from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const ortPkgPath = path.resolve(rootDir, 'node_modules/onnxruntime-web/package.json');
const ortVersion = fs.existsSync(ortPkgPath)
  ? (JSON.parse(fs.readFileSync(ortPkgPath, 'utf8')) as {version: string}).version
  : '';
const mediapipePkgPath = path.resolve(rootDir, 'node_modules/@mediapipe/tasks-vision/package.json');
const mediapipeVersion = fs.existsSync(mediapipePkgPath)
  ? (JSON.parse(fs.readFileSync(mediapipePkgPath, 'utf8')) as {version: string}).version
  : '';
const ortCdnBase = ortVersion
  ? `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ortVersion}/dist/`
  : '';

export default defineConfig(() => {
  return {
    define: {
      __ORT_VERSION__: JSON.stringify(ortVersion),
      __MEDIAPIPE_VERSION__: JSON.stringify(mediapipeVersion),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'strip-mediapipe-missing-sourcemap',
        load(id: string) {
          const cleanId = id.split('?')[0].replace(/\\/g, '/');
          if (
            cleanId.endsWith('/@mediapipe/tasks-vision/vision_bundle.mjs') &&
            fs.existsSync(cleanId)
          ) {
            const code = fs.readFileSync(cleanId, 'utf8');
            return {
              code: code.replace(/\/\/#\s*sourceMappingURL=[^\r\n]*/g, ''),
              map: null,
            };
          }
          return null;
        },
      },
      // @huggingface/transformers sets ONNX_ENV.wasm.proxy = false and loads WASM
      // from jsDelivr CDN at runtime, but onnxruntime-web's unused proxy branch
      // contains a static `new URL("ort-wasm-simd-threaded.asyncify.wasm", import.meta.url)`
      // that makes Vite emit a 25.6 MiB file (over Cloudflare Pages' 25 MB limit).
      // Rewrite that static URL to the exact same CDN path without touching models.
      {
        name: 'externalize-onnx-proxy-wasm',
        transform(code: string, id: string) {
          if (!ortCdnBase) return null;
          const cleanId = id.split('?')[0].replace(/\\/g, '/');
          if (!cleanId.includes('/onnxruntime-web/dist/')) return null;
          if (!code.includes('ort-wasm-simd-threaded')) return null;
          const replaced = code.replace(
            /new\s+URL\(\s*["'](ort-wasm-simd-threaded(?:\.(?:asyncify|jsep|jspi))?\.wasm)["']\s*,\s*import\.meta\.url\s*\)\.href/g,
            (_m, file: string) => JSON.stringify(`${ortCdnBase}${file}`),
          );
          if (replaced === code) return null;
          return {code: replaced, map: null};
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'preview-strict-missing-assets',
        configurePreviewServer(server) {
          const distDir = path.resolve(rootDir, 'dist');
          return () => {
            server.middlewares.stack.unshift({
              route: '',
              handle(req: IncomingMessage, res: ServerResponse, next: () => void) {
                const rawUrl = (req.url || '/').split('?')[0];
                if (rawUrl.startsWith('/assets/')) {
                  const candidate = path.resolve(distDir, '.' + rawUrl);
                  const insideDist = candidate.startsWith(distDir + path.sep);
                  if (!insideDist || !fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
                    res.statusCode = 404;
                    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
                    res.setHeader('Cache-Control', 'no-store');
                    res.end('Not Found');
                    return;
                  }
                } else if (rawUrl === '/' || rawUrl.endsWith('.html')) {
                  const origSetHeader = res.setHeader.bind(res);
                  res.setHeader = (name: string, value: number | string | readonly string[]) => {
                    if (name.toLowerCase() === 'cache-control') {
                      return origSetHeader(name, 'no-cache, must-revalidate');
                    }
                    return origSetHeader(name, value);
                  };
                  origSetHeader('Cache-Control', 'no-cache, must-revalidate');
                }
                next();
              },
            });
          };
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
      exclude: ['@mediapipe/tasks-vision'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
