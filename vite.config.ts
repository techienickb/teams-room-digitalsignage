import react from "@vitejs/plugin-react";
import checker from "vite-plugin-checker";
import { defineConfig } from "vite";
import fs from "fs";
import { resolve } from "path";

const isLocalDev = process.env.NODE_ENV !== "production" && !process.env.CI;
const isProdBuild = process.env.BUILD_MODE === "production" || false;

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    react(),
    checker({
      typescript: true,
      eslint: {
        lintCommand: "eslint ./src",
      },
    }),
  ],
  server: isLocalDev
    ? {
        port: 3000,
        https: {
          key: fs.readFileSync(
            resolve(import.meta.dirname, "localhost-key.pem"),
          ),
          cert: fs.readFileSync(resolve(import.meta.dirname, "localhost.pem")),
        },
        hmr: {
          protocol: "wss",
          host: "localhost",
          port: 3000,
        },
      }
    : {
        port: 3000,
      },
  build: {
    outDir: "build",
    sourcemap: !isProdBuild,
    commonjsOptions: {
      include: ["node_modules/**"],
      transformMixedEsModules: true,
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("@fluentui")) {
              return "fluentui";
            }
            if (
              id.includes("react") ||
              id.includes("react-dom") ||
              id.includes("react-router-dom")
            ) {
              return "react-vendor";
            }
            return "vendor";
          }
        },
      },
    },
  },
});
