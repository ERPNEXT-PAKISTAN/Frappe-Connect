import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@frappe-connect/shared": path.join(root, "packages/shared/src/index.ts"),
      "@frappe-connect/security": path.join(root, "packages/security/src/index.ts"),
      "@frappe-connect/database": path.join(root, "packages/database/src/index.ts"),
      "@frappe-connect/queue": path.join(root, "packages/queue/src/index.ts"),
      "@frappe-connect/providers": path.join(root, "packages/providers/src/index.ts"),
      "@frappe-connect/erpnext": path.join(root, "packages/erpnext/src/index.ts"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    reporters: ["default"],
    testTimeout: 15000,
  },
});
