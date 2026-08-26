/// <reference types="vite/client" />

/** Build-time constant injected by vite's `define` (vite.config.ts) from package.json#version —
 * the About screen's Version row (settings-screen tech-plan D9). Declared here so TypeScript
 * sees it everywhere; never assigned at runtime. */
declare const __APP_VERSION__: string;
