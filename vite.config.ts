/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import profile from './src/data/profile.ts';
import { escapeHtml } from './src/utils/markup.ts';

/** Values for the {{placeholders}} in index.html. */
const facts: Record<string, unknown> = {
  ...profile,
  ...Object.fromEntries(profile.contact.map(({ label, url }) => [label, url])),
};

function lookUp(name: string) {
  const fact = facts[name];
  if (typeof fact === 'string') return escapeHtml(fact);
  throw new Error(`index.html asks for {{${name}}}, which is not a text in the profile`);
}

const profileInHtml: Plugin = {
  name: 'profile-in-html',
  transformIndexHtml: (page) => page.replace(/\{\{(\w+)\}\}/g, (_, name: string) => lookUp(name)),
};

export default defineConfig({
  base: './',
  plugins: [react(), profileInHtml],
  build: { assetsInlineLimit: 20 * 1024, chunkSizeWarningLimit: 700 },
  test: { environment: 'jsdom', setupFiles: './src/setupTests.ts' },
});
