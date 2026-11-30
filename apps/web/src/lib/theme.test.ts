import { readdirSync, readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

describe("CSS variables in the global stylesheets", () => {
  it("has no gradient tokens and keeps the core layout selectors", () => {
    const stylesDir = join(__dirname, "../styles");
    const content = readdirSync(stylesDir)
      .map((f) => readFileSync(join(stylesDir, f), "utf-8"))
      .join("\n");

    expect(content).not.toMatch(/--gradient-|--color-fintech-/);
    expect(content).toContain(".visually-hidden");
    expect(content).toContain(".logo-header {");
    expect(content).toContain(".brand-name {");
    expect(content).toContain(".columns-grid {");
    expect(content).toContain(".compact-controls-strip {");
  });
});
