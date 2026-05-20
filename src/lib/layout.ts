import type { MindMapNode } from "@/types";

export interface LayoutNode {
  x: number;
  y: number;
  text: string;
  children: string[];
}

const LEVEL_RADIUS = 180;
const CHILD_SPREAD = 0.8;

export function calculateLayout(
  root: MindMapNode,
  canvasWidth: number,
  canvasHeight: number
): Map<string, LayoutNode> {
  const nodes = new Map<string, LayoutNode>();
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;

  function layoutNode(node: MindMapNode, level: number, angle: number, sectorAngle: number) {
    const r = level * LEVEL_RADIUS;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);

    nodes.set(node.id, {
      x,
      y,
      text: node.text,
      children: node.children.map((c) => c.id),
    });

    const childCount = node.children.length;
    if (childCount === 0) return;

    const childSector = sectorAngle * CHILD_SPREAD;
    const startAngle = angle - childSector / 2;
    const stepAngle = childCount > 1 ? childSector / (childCount - 1) : 0;

    node.children.forEach((child, i) => {
      const childAngle = childCount === 1 ? angle : startAngle + stepAngle * i;
      layoutNode(child, level + 1, childAngle, stepAngle * 0.9);
    });
  }

  // Root at center, children distributed around 360 degrees
  const firstLevelCount = root.children.length;
  if (firstLevelCount > 0) {
    const stepAngle = (2 * Math.PI) / firstLevelCount;
    root.children.forEach((child, i) => {
      const angle = stepAngle * i - Math.PI / 2; // Start from top
      const sectorAngle = stepAngle;
      layoutNode(child, 1, angle, sectorAngle);
    });
  }

  nodes.set(root.id, {
    x: cx,
    y: cy,
    text: root.text,
    children: root.children.map((c) => c.id),
  });

  return nodes;
}
