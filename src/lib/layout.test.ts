import { describe, it, expect } from "vitest";
import { calculateLayout, type LayoutNode } from "./layout";
import type { MindMapNode } from "@/types";

describe("layout", () => {
  const simpleTree: MindMapNode = {
    id: "root",
    text: "Root",
    children: [
      { id: "a", text: "Child A", children: [] },
      { id: "b", text: "Child B", children: [] },
    ],
  };

  it("positions root at center", () => {
    const nodes = calculateLayout(simpleTree, 800, 600);
    const root = nodes.get("root");
    expect(root).toBeDefined();
    expect(root!.x).toBe(400);
    expect(root!.y).toBe(300);
  });

  it("spreads first-level children around root", () => {
    const nodes = calculateLayout(simpleTree, 800, 600);
    const a = nodes.get("a");
    const b = nodes.get("b");
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    expect(a!.x === b!.x && a!.y === b!.y).toBe(false);
  });

  it("returns root node for tree with no children", () => {
    const nodes = calculateLayout({ id: "x", text: "X", children: [] }, 800, 600);
    expect(nodes.get("x")).toBeDefined();
  });

  it("handles nested children", () => {
    const deepTree: MindMapNode = {
      id: "root",
      text: "R",
      children: [
        {
          id: "a",
          text: "A",
          children: [
            { id: "a1", text: "A1", children: [] },
            { id: "a2", text: "A2", children: [] },
          ],
        },
        { id: "b", text: "B", children: [] },
      ],
    };
    const nodes = calculateLayout(deepTree, 800, 600);
    expect(nodes.size).toBe(5);
    expect(nodes.get("a1")).toBeDefined();
    expect(nodes.get("a2")).toBeDefined();
  });
});
