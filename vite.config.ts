import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative paths, so the built page also works from a subfolder.
export default defineConfig({ base: './', plugins: [react()] });
