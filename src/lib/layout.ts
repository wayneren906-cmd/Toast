import type { MindMapNode } from "@/types";

export interface LayoutNode {
  x: number;
  y: number;
  text: string;
  children: string[];
  level: number;
  textWidth: number;
}

const BASE_LEVEL_RADIUS = 180;
const CHILD_SPREAD = 0.85;
const MIN_SECTOR_ANGLE = Math.PI / 6;
export const MIN_NODE_GAP = 20;

function estimateTextWidth(text: string, fontSize: number): number {
  let width = 0;
  for (const char of text) {
    width += /[一-鿿　-〿＀-￯]/.test(char)
      ? fontSize
      : fontSize * 0.55;
  }
  return width;
}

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
