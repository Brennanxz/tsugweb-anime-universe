import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const deployment = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  buildCommand: string;
  framework: string | null;
  outputDirectory?: string;
  rewrites?: unknown[];
};
const manifest = JSON.parse(readFileSync("package.json", "utf8")) as {
  scripts: Record<string, string>;
};

describe("Vercel server deployment", () => {
  it("builds with the Vercel server preset instead of serving a static SPA", () => {
    expect(deployment.buildCommand).toBe("bun run build:vercel");
    expect(manifest.scripts["build:vercel"]).toBe("NITRO_PRESET=vercel vite build");
    expect(deployment.framework).toBeNull();
    expect(deployment.outputDirectory).toBeUndefined();
    expect(deployment.rewrites).toBeUndefined();
  });

  it("keeps the default build host-neutral for Lovable", () => {
    expect(manifest.scripts["build"]).toBe("vite build");
  });
});