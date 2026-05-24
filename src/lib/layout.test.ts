import { describe, it, expect } from "vitest";
import { calculateLayout, MIN_NODE_GAP, type LayoutNode } from "./layout";
import type { MindMapNode } from "@/types";

describe("calculateLayout", () => {
  const simpleTree: MindMapNode = {
    id: "root",
    text: "Root",
    children: [
      { id: "a", text: "Child A", children: [] },
      { id: "b", text: "Child B", children: [] },
    ],
  };

  it("positions root at origin", () => {
    const nodes = calculateLayout(simpleTree, 800, 600);
    const root = nodes.get("root")!;
    expect(root.x).toBe(0);
    expect(root.y).toBe(0);
    expect(root.level).toBe(0);
    expect(root.textWidth).toBeGreaterThan(0);
  });

  it("spreads first-level children around root (not overlapping)", () => {
    const nodes = calculateLayout(simpleTree, 800, 600);
    const a = nodes.get("a")!;
    const b = nodes.get("b")!;
    expect(a.level).toBe(1);
    expect(b.level).toBe(1);
    const samePos = Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01;
    expect(samePos).toBe(false);
  });

  it("returns root node for tree with no children", () => {
    const nodes = calculateLayout({ id: "x", text: "X", children: [] }, 800, 600);
    expect(nodes.get("x")!.level).toBe(0);
    expect(nodes.get("x")!.children).toEqual([]);
  });

  it("handles nested children and includes all levels", () => {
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
    expect(nodes.get("a1")!.level).toBe(2);
    expect(nodes.get("a2")!.level).toBe(2);
    expect(nodes.get("b")!.level).toBe(1);
  });

  it("offsets single child from parent angle", () => {
    const singleChildTree: MindMapNode = {
      id: "root",
      text: "R",
      children: [{ id: "only", text: "Only child", children: [] }],
    };
    const nodes = calculateLayout(singleChildTree, 800, 600);
    const child = nodes.get("only")!;
    const distance = Math.sqrt(child.x ** 2 + child.y ** 2);
    expect(distance).toBeGreaterThan(0);
  });

  it("resolves collisions: no two same-level nodes within MIN_NODE_GAP - 1", () => {
    const crowded: MindMapNode = {
      id: "root",
      text: "R",
      children: Array.from({ length: 10 }, (_, i) => ({
        id: `c${i}`,
        text: `Child ${i}`,
        children: [],
      })),
    };
    const nodes = calculateLayout(crowded, 800, 600);
    for (const [id1, n1] of nodes) {
      if (n1.level !== 1) continue;
      for (const [id2, n2] of nodes) {
        if (n2.level !== 1 || id1 >= id2) continue;
        const dist = Math.sqrt((n1.x - n2.x) ** 2 + (n1.y - n2.y) ** 2);
        expect(dist).toBeGreaterThanOrEqual(MIN_NODE_GAP - 1);
      }
    }
  });
});
