import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
base: 'ai-vision1'
export default defineConfig({ plugins: [react()], server: { port: 5173 } });
