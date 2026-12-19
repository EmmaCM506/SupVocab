import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// fs.allow: permite leer ../content/units (la fuente de verdad) desde el frontend.
export default defineConfig({ plugins: [react()], server: { fs: { allow: ['..'] } } });
