import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react(),{name:'version-worker',closeBundle(){const worker=readFileSync('public/service-worker.js','utf8'),hash=createHash('sha256').update(worker).update(readdirSync('dist/assets').sort().join(',')).digest('hex').slice(0,12);writeFileSync('dist/service-worker.js',worker.replace('__BUILD__',hash))}}],
  build: { outDir: "dist", sourcemap: false },
});
