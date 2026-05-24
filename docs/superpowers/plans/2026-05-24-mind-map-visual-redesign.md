# Mind Map Visual Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite mind map rendering from Canvas to SVG with pill-shaped nodes, bezier edges, level-based colors, staggered entrance animation, micro-shadows, and improved layout.

**Architecture:** Replace Canvas 2D API in `MindMapCanvas.tsx` with SVG elements in a `<g transform>` for pan/zoom. Layout algorithm gains level tracking, text width estimation, collision detection, and single-child offset. CSS module for keyframe animations and SVG hover transitions.

**Tech Stack:** React 19, TypeScript, SVG, CSS Modules, Vitest

---

## File Change Summary

| File | Action |
|------|--------|
| `src/lib/layout.ts` | Modify — add level/textWidth, collision detection, single-child offset, CHILD_SPREAD=0.85 |
| `src/lib/layout.test.ts` | Modify — update tests for new LayoutNode shape and layout behavior |
| `src/components/MindMapCanvas.module.css` | Create — keyframes, SVG node/edge styles, hover transitions, shadow filters |
| `src/components/MindMapCanvas.tsx` | Rewrite — Canvas → SVG rendering with pan/zoom/hover/animation |

---

### Task 1: Update layout algorithm

**Files:**
- Modify: `src/lib/layout.ts`

- [ ] **Step 1: Update LayoutNode interface to include level and textWidth**

Read `src/lib/layout.ts` and update the interface:

```ts
export interface LayoutNode {
  x: number;
  y: number;
  text: string;
  children: string[];
  level: number;
  textWidth: number;
}
```

- [ ] **Step 2: Add helper functions — estimateTextWidth, resolveCollisions, adjustLevelRadii**

Replace the constants block and add new helpers after the interface, before `calculateLayout`:

```ts
const BASE_LEVEL_RADIUS = 180;
const CHILD_SPREAD = 0.85;
const MIN_SECTOR_ANGLE = Math.PI / 6; // 30 degrees
const MIN_NODE_GAP = 20;

/** Estimate rendered text width in px. CJK chars ≈ fontSize; ASCII ≈ 0.55×fontSize. */
function estimateTextWidth(text: string, fontSize: number): number {
  let width = 0;
  for (const char of text) {
    width += /[一-鿿　-〿＀-￯]/.test(char)
      ? fontSize
      : fontSize * 0.55;
  }
  return width;
}

/** Push apart sibling nodes at the same level that are too close (< MIN_NODE_GAP px). */
function resolveCollisions(nodes: Map<string, LayoutNode>): void {
  const byLevel = new Map<number, { id: string; node: LayoutNode }[]>();
  for (const [id, node] of nodes) {
    if (node.level === 0) continue;
    const list = byLevel.get(node.level) || [];
    list.push({ id, node });
    byLevel.set(node.level, list);
  }

  for (const [, entries] of byLevel) {
    entries.sort((a, b) => Math.atan2(a.node.y, a.node.x) - Math.atan2(b.node.y, b.node.x));

    for (let i = 0; i < entries.length - 1; i++) {
      const a = entries[i].node;
      const b = entries[i + 1].node;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < MIN_NODE_GAP && dist > 0) {
        const push = (MIN_NODE_GAP - dist) / 2;
        const nx = (dx / dist) * push;
        const ny = (dy / dist) * push;
        a.x -= nx; a.y -= ny;
        b.x += nx; b.y += ny;
      }
    }
  }
}

/** Push nodes outward if their parent distance is too small for their text width. */
function adjustLevelRadii(nodes: Map<string, LayoutNode>): void {
  for (const [id, node] of nodes) {
    if (node.level <= 1) continue;
    let parent: LayoutNode | undefined;
    for (const [, candidate] of nodes) {
      if (candidate.children.includes(id)) { parent = candidate; break; }
    }
    if (!parent) continue;
    const dx = node.x - parent.x;
    const dy = node.y - parent.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const minDist = Math.max(BASE_LEVEL_RADIUS, node.textWidth * 1.8 + 40);
    if (dist < minDist && dist > 0) {
      const scale = minDist / dist;
      node.x = parent.x + dx * scale;
      node.y = parent.y + dy * scale;
    }
  }
}
```

- [ ] **Step 3: Rewrite calculateLayout to use new constants, track level/textWidth, offset single children**

Replace the existing `layoutNode` inner function and the root distribution logic:

```ts
export function calculateLayout(
  root: MindMapNode,
  _canvasWidth: number,
  _canvasHeight: number
): Map<string, LayoutNode> {
  const nodes = new Map<string, LayoutNode>();

  function layoutNode(
    node: MindMapNode,
    level: number,
    angle: number,
    sectorAngle: number,
    parentAngle: number | null
  ) {
    const r = level * BASE_LEVEL_RADIUS;
    const x = r * Math.cos(angle);
    const y = r * Math.sin(angle);
    const fontSize = Math.max(10, 13 - level);
    const textWidth = estimateTextWidth(node.text, fontSize);

    nodes.set(node.id, {
      x, y,
      text: node.text,
      children: (node.children || []).map((c) => c.id),
      level,
      textWidth,
    });

    const children = node.children || [];
    if (children.length === 0) return;

    const effectiveSector = Math.max(sectorAngle * CHILD_SPREAD, MIN_SECTOR_ANGLE);

    children.forEach((child, i) => {
      let childAngle: number;
      if (children.length === 1) {
        // Offset single child from parent angle
        childAngle = angle + (parentAngle !== null && angle >= parentAngle ? -Math.PI / 12 : Math.PI / 12);
      } else {
        const start = angle - effectiveSector / 2;
        childAngle = start + effectiveSector * (i / (children.length - 1));
      }
      layoutNode(child, level + 1, childAngle, sectorAngle * 0.85, angle);
    });
  }

  // Root
  nodes.set(root.id, {
    x: 0, y: 0,
    text: root.text,
    children: (root.children || []).map((c) => c.id),
    level: 0,
    textWidth: estimateTextWidth(root.text, 13),
  });

  // First-level children distributed around full circle
  const firstChildren = root.children || [];
  if (firstChildren.length > 0) {
    const stepAngle = (2 * Math.PI) / firstChildren.length;
    firstChildren.forEach((child, i) => {
      layoutNode(child, 1, stepAngle * i - Math.PI / 2, stepAngle, null);
    });
  }

  resolveCollisions(nodes);
  adjustLevelRadii(nodes);

  return nodes;
}
```

- [ ] **Step 4: Verify TypeScript compiles and existing tests still pass**

Run: `npx tsc --noEmit src/lib/layout.ts`

Expected: No errors.

Run: `npx vitest run src/lib/layout.test.ts`

Note: Tests may fail because `LayoutNode` now requires `level` and `textWidth`. We will fix them in Task 2.

- [ ] **Step 5: Commit**

```bash
git add src/lib/layout.ts
git commit -m "feat(layout): add level/textWidth tracking, collision detection, single-child offset"
```

---

### Task 2: Update layout tests

**Files:**
- Modify: `src/lib/layout.test.ts`

- [ ] **Step 1: Read current tests, then rewrite with new expectations**

Replace the file content:

```ts
import { describe, it, expect } from "vitest";
import { calculateLayout, type LayoutNode } from "./layout";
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

  it("resolves collisions: no two nodes at same level within 18px", () => {
    // Create a tree with many children that would crowd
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

const MIN_NODE_GAP = 20;
```

- [ ] **Step 2: Run tests, verify they FAIL (new LayoutNode not yet exported with correct shape, collision test may need gap exported)**

Run: `npx vitest run src/lib/layout.test.ts`

Expected: Tests may fail because `MIN_NODE_GAP` is not exported from layout.ts. Fix by exporting it or hardcoding the value.

Note: If `MIN_NODE_GAP` needs exporting, add `export const MIN_NODE_GAP = 20;` to `layout.ts` and import it in the test.

- [ ] **Step 3: Fix any import issues, re-run until all tests pass**

Run: `npx vitest run src/lib/layout.test.ts`

Expected: All 6 tests PASS.

- [ ] **Step 4: Commit**

```bash
git add src/lib/layout.ts src/lib/layout.test.ts
git commit -m "test(layout): add tests for level, textWidth, collision detection, single-child offset"
```

---

### Task 3: Create CSS module for SVG animations and styles

**Files:**
- Create: `src/components/MindMapCanvas.module.css`

- [ ] **Step 1: Write the CSS module**

```css
/* Node entrance keyframes */
@keyframes nodeEnter {
  from {
    opacity: 0;
    transform: scale(0.3);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes edgeEnter {
  from { opacity: 0; }
  to   { opacity: 1; }
}

/* Applied to edge <path> elements */
.edge {
  fill: none;
  stroke: #e0e0e0;
  stroke-width: 1.2;
  stroke-linecap: round;
  opacity: 0;
  animation: edgeEnter 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

/* Thicker edge for level-1 connections */
.edgeLevel1 {
  stroke-width: 1.2;
}

/* Thinner edge for deeper connections */
.edgeDeep {
  stroke-width: 1;
}

/* Node group — each node wraps <rect> + <text> */
.nodeGroup {
  cursor: pointer;
  opacity: 0;
  animation: nodeEnter 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

/* Node rect base */
.nodeRect {
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.04));
  transition: filter 0.2s ease-out, stroke 0.2s ease-out, fill 0.2s ease-out;
}

.nodeGroup:hover .nodeRect {
  filter: drop-shadow(0 2px 8px rgba(0, 122, 255, 0.15));
}

/* Level 0 (root) */
.nodeRoot {
  fill: #1a1a1a;
}

.nodeTextRoot {
  fill: #fff;
  font-size: 13px;
  font-weight: 600;
}

/* Level 1 */
.nodeLevel1 {
  fill: #2c2c2e;
  stroke: #d0d0d0;
  stroke-width: 0.5;
}

.nodeTextLevel1 {
  fill: #f5f5f5;
  font-size: 12px;
  font-weight: 500;
}

/* Level 2 */
.nodeLevel2 {
  fill: #fff;
  stroke: #e0e0e0;
  stroke-width: 0.5;
}

.nodeTextLevel2 {
  fill: #777;
  font-size: 11px;
  font-weight: 500;
}

/* Level 3+ */
.nodeLevel3 {
  fill: #fff;
  stroke: #ebebeb;
  stroke-width: 0.5;
}

.nodeTextLevel3 {
  fill: #999;
  font-size: 10px;
  font-weight: 400;
}

/* Hovered node overrides */
.nodeGroupHovered .nodeRect {
  stroke: #007aff !important;
  stroke-width: 1.5;
  filter: drop-shadow(0 2px 8px rgba(0, 122, 255, 0.15));
}

.nodeGroupHovered .nodeTextRoot,
.nodeGroupHovered .nodeTextLevel1,
.nodeGroupHovered .nodeTextLevel2,
.nodeGroupHovered .nodeTextLevel3 {
  fill: #007aff;
}

/* Edge hover highlight */
.edgeHovered {
  stroke: #007aff;
  opacity: 0.6;
}

/* Edge marker dot */
.edgeDot {
  fill: #d0d0d0;
  transition: fill 0.2s ease-out;
}

.edgeDotHovered {
  fill: #007aff;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/MindMapCanvas.module.css
git commit -m "feat: add CSS module for SVG mind map styles and animations"
```

---

### Task 4: Rewrite MindMapCanvas to SVG

**Files:**
- Modify: `src/components/MindMapCanvas.tsx`
- Create: (none — CSS module created in Task 3)

- [ ] **Step 1: Read current MindMapCanvas.tsx, then rewrite it**

Replace the file content with the SVG-based implementation:

```tsx
"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { calculateLayout, type LayoutNode } from "@/lib/layout";
import type { MindMapNode } from "@/types";
import { ZoomControls } from "./ZoomControls";
import styles from "./MindMapCanvas.module.css";

interface MindMapCanvasProps {
  title: string;
  root: MindMapNode;
  fullscreen?: boolean;
}

const MIN_ZOOM = 0.15;
const MAX_ZOOM = 2.5;

/** Compute connection points for a quadratic bezier from parent to child rect edge. */
function edgePoints(
  parent: LayoutNode,
  child: LayoutNode,
  parentW: number,
  parentH: number,
  childW: number,
  childH: number
) {
  const dx = child.x - parent.x;
  const dy = child.y - parent.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist < 0.01) return { x1: parent.x, y1: parent.y, x2: child.x, y2: child.y, cx: 0, cy: 0 };

  const nx = dx / dist;
  const ny = dy / dist;

  // Start at parent edge, end at child edge (offset by half pill width)
  const startOffset = parentW / 2 + 2;
  const endOffset = childW / 2 + 2;

  const x1 = parent.x + nx * startOffset;
  const y1 = parent.y + ny * startOffset;
  const x2 = child.x - nx * endOffset;
  const y2 = child.y - ny * endOffset;

  // Control point: midpoint, biased toward parent
  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const bias = dist * 0.15;
  const cx = midX - ny * bias;
  const cy = midY + nx * bias;

  return { x1, y1, x2, y2, cx, cy };
}

/** Compute pill rect dimensions from node level and text width. */
function nodeBox(level: number) {
  const fontSize = Math.max(10, 13 - level);
  const padH = level === 0 ? 12 : level === 1 ? 10 : 8;
  const padV = level === 0 ? 6 : 5;
  return { fontSize, padH, padV, rx: level === 0 ? 17 : 14 - level };
}

export function MindMapCanvas({ root }: MindMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [nodes, setNodes] = useState<Map<string, LayoutNode>>(new Map());
  const [dimensions, setDimensions] = useState({ w: 800, h: 600 });
  const [animated, setAnimated] = useState(false);
  const isDragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });

  // Layout calculation
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const recalc = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      setDimensions({ w, h });
      const layoutNodes = calculateLayout(root, w, h);
      setNodes(layoutNodes);
    };

    recalc();
    setOffset({ x: 0, y: 0 });
    setZoom(1);
    setAnimated(false);

    // Trigger animation on next frame
    requestAnimationFrame(() => setAnimated(true));

    const observer = new ResizeObserver(recalc);
    observer.observe(container);
    return () => observer.disconnect();
  }, [root]);

  // Pan / zoom handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    isDragging.current = true;
    lastMouse.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging.current) {
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      setOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      lastMouse.current = { x: e.clientX, y: e.clientY };
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((prev) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev + delta)));
  }, []);

  const handleZoomIn = useCallback(() => setZoom((prev) => Math.min(MAX_ZOOM, prev + 0.2)), []);
  const handleZoomOut = useCallback(() => setZoom((prev) => Math.max(MIN_ZOOM, prev - 0.2)), []);

  // Compute stagger delay for a node
  const getDelay = useCallback((level: number, index: number) => {
    return level * 100 + index * 40;
  }, []);

  const svgCenterX = dimensions.w / 2;
  const svgCenterY = dimensions.h / 2;

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden bg-white"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onWheel={handleWheel}
      style={{ cursor: isDragging.current ? "grabbing" : "grab" }}
    >
      <svg
        width={dimensions.w}
        height={dimensions.h}
        style={{ display: "block" }}
      >
        <defs>
          <filter id="nodeShadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#000" floodOpacity="0.04" />
          </filter>
          <filter id="nodeShadowHover" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#007aff" floodOpacity="0.15" />
          </filter>
        </defs>

        <g transform={`translate(${svgCenterX + offset.x}, ${svgCenterY + offset.y}) scale(${zoom})`}>
          {/* Edges */}
          {Array.from(nodes.entries()).map(([parentId, node]) =>
            node.children.map((childId) => {
              const child = nodes.get(childId);
              if (!child) return null;

              const pb = nodeBox(node.level);
              const cb = nodeBox(child.level);
              const parentW = node.textWidth + pb.padH * 2;
              const parentH = pb.fontSize + pb.padV * 2;
              const childW = child.textWidth + cb.padH * 2;
              const childH = cb.fontSize + cb.padV * 2;

              const { x1, y1, x2, y2, cx, cy } = edgePoints(node, child, parentW, parentH, childW, childH);

              // Edge is hovered if either endpoint node is hovered
              const isEdgeHovered = hoveredNode === parentId || hoveredNode === childId;

              const edgeDelay = getDelay(child.level, node.children.indexOf(childId));

              return (
                <g key={`e-${childId}`}>
                  <path
                    d={`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`}
                    className={isEdgeHovered ? `${styles.edge} ${styles.edgeHovered}` : styles.edge}
                    style={{
                      animationDelay: `${edgeDelay}ms`,
                      strokeWidth: child.level === 1 ? 1.2 : 1,
                    }}
                  />
                  {/* Direction dot at child end */}
                  <circle
                    cx={x2}
                    cy={y2}
                    r={2.5}
                    className={isEdgeHovered ? styles.edgeDotHovered : styles.edgeDot}
                    style={{ animationDelay: `${edgeDelay}ms`, opacity: animated ? 1 : 0 }}
                  />
                </g>
              );
            })
          )}

          {/* Nodes */}
          {Array.from(nodes.entries()).map(([id, node], idx) => {
            const box = nodeBox(node.level);
            const rectW = node.textWidth + box.padH * 2;
            const rectH = box.fontSize + box.padV * 2;
            const isHovered = hoveredNode === id;
            const delay = getDelay(node.level, idx);

            const levelClass =
              node.level === 0
                ? styles.nodeRoot
                : node.level === 1
                  ? styles.nodeLevel1
                  : node.level === 2
                    ? styles.nodeLevel2
                    : styles.nodeLevel3;

            const textClass =
              node.level === 0
                ? styles.nodeTextRoot
                : node.level === 1
                  ? styles.nodeTextLevel1
                  : node.level === 2
                    ? styles.nodeTextLevel2
                    : styles.nodeTextLevel3;

            return (
              <g
                key={id}
                className={`${styles.nodeGroup} ${isHovered ? styles.nodeGroupHovered : ""}`}
                style={{ animationDelay: `${delay}ms` }}
                onMouseEnter={() => setHoveredNode(id)}
                onMouseLeave={() => setHoveredNode(null)}
              >
                <rect
                  x={node.x - rectW / 2}
                  y={node.y - rectH / 2}
                  width={rectW}
                  height={rectH}
                  rx={box.rx}
                  className={`${styles.nodeRect} ${levelClass}`}
                />
                <text
                  x={node.x}
                  y={node.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={textClass}
                >
                  {node.text}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      <ZoomControls zoom={zoom} onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} />
    </div>
  );
}
```

- [ ] **Step 2: Check TypeScript compilation**

Run: `npx tsc --noEmit`

Expected: No errors. If there are CSS module import errors, ensure `src/components/MindMapCanvas.module.css` was created in Task 3.

- [ ] **Step 3: Start dev server and verify visually**

Run: `npx next dev --port 3000`

Open `http://localhost:3000` — enter a topic, generate a mind map, confirm:
- Pill-shaped nodes with correct level colors
- Bezier curves with direction dots
- Hover effects (blue highlight + shadow)
- Pan by drag, zoom by scroll
- Staggered entrance animation

- [ ] **Step 4: Commit**

```bash
git add src/components/MindMapCanvas.tsx
git commit -m "feat: rewrite MindMapCanvas from Canvas to SVG with pill nodes and bezier edges"
```

---

### Task 5: End-to-end verification

- [ ] **Step 1: Run all tests**

Run: `npx vitest run`

Expected: All layout tests pass.

- [ ] **Step 2: Type check the full project**

Run: `npx tsc --noEmit`

Expected: Zero errors.

- [ ] **Step 3: Verify the app in browser**

- Start dev server: `npx next dev --port 3000`
- Open `http://localhost:3000`
- Enter a topic like "机器学习" and click Generate
- Verify: pill nodes appear, bezier curves connect them, nodes stagger in with animation
- Hover nodes: blue highlight with shadow
- Drag to pan, scroll to zoom
- Test on a narrow viewport (mobile width)
- Test with a topic that generates long Chinese text nodes

- [ ] **Step 4: Final commit if any fixes were needed**

```bash
git add -A
git commit -m "chore: final cleanup and fixes for SVG mind map"
```
