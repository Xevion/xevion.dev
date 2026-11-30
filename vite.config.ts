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

const wasmPrefix = "\0dev-wasm:";

// Dev SSR runs in Node, where the Cloudflare plugin's CompiledWasm support (build only) is
// absent. Serve each .wasm import as a compiled WebAssembly.Module, as workerd would.
const devWasmModule: Plugin = {
  name: "dev-wasm-module",
  apply: "serve",
  enforce: "pre",
  applyToEnvironment: (environment) => environment.name === "ssr",
  resolveId: {
    filter: { id: /\.wasm(\?module)?$/ },
    async handler(source, importer, options) {
      const resolved = await this.resolve(source, importer, {
        ...options,
        skipSelf: true,
      });
      if (!resolved) return;
      return wasmPrefix + resolved.id.replace(/\?module$/, "");
    },
  },
  load: {
    filter: { id: { include: [new RegExp(`^${wasmPrefix}`)] } },
    handler(id) {
      const file = JSON.stringify(id.slice(wasmPrefix.length));
      return `import { readFileSync } from "node:fs";\nexport default new WebAssembly.Module(readFileSync(${file}));`;
    },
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
      // Keeps the full route list out of the public client bundle.
      router: { resolution: "server" },
      version: { pollInterval: 300_000 },
    }),
    Icons({ compiler: "svelte" }),
    printDevUrl,
    devWasmModule,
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
