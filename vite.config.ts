import adapter from "@sveltejs/adapter-cloudflare";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig, type Plugin } from "vite";
import Icons from "unplugin-icons/vite";

// logLevel "warn" hides Vite's own URL banner, so announce the dev address directly.
const printDevUrl: Plugin = {
  name: "print-dev-url",
  apply: "serve",
  configureServer(server) {
    server.httpServer?.once("listening", () => {
      const address = server.httpServer?.address();
      if (address && typeof address === "object") {
        const base = server.config.base.replace(/\/$/, "");
        console.log(
          `\n  dev server: http://localhost:${address.port}${base}/\n`,
        );
      }
    });
  },
};

export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter(),
      inlineStyleThreshold: 2000,
      paths: {
        relative: false /* Required for PostHog session replay with SSR */,
      },
      // Keeps the full route list (admin included) out of the public client bundle.
      router: { resolution: "server" },
      version: { pollInterval: 300_000 },
    }),
    Icons({ compiler: "svelte" }),
    printDevUrl,
  ],
  logLevel: "warn",
  clearScreen: false,
  server: {
    fs: {
      allow: ["styled-system"],
    },
    watch: {
      ignored: ["**/.svelte-kit/generated/**", "**/styled-system/**"],
    },
  },
});
