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

  const startOffset = Math.min(parentW, parentH) / 2 + 2;
  const endOffset = Math.min(childW, childH) / 2 + 2;

  const x1 = parent.x + nx * startOffset;
  const y1 = parent.y + ny * startOffset;
  const x2 = child.x - nx * endOffset;
  const y2 = child.y - ny * endOffset;

  const midX = (x1 + x2) / 2;
  const midY = (y1 + y2) / 2;
  const bias = dist * 0.15;
  const cx = midX - ny * bias;
  const cy = midY + nx * bias;

  return { x1, y1, x2, y2, cx, cy };
}

/** Compute pill rect dimensions from node level. */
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
    requestAnimationFrame(() => setAnimated(true));

    const observer = new ResizeObserver(recalc);
    observer.observe(container);
    return () => observer.disconnect();
  }, [root]);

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

  function getDelay(level: number, index: number) {
    return level * 100 + index * 40;
  }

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
              node.level === 0 ? styles.nodeRoot
                : node.level === 1 ? styles.nodeLevel1
                : node.level === 2 ? styles.nodeLevel2
                : styles.nodeLevel3;

            const textClass =
              node.level === 0 ? styles.nodeTextRoot
                : node.level === 1 ? styles.nodeTextLevel1
                : node.level === 2 ? styles.nodeTextLevel2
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
                <text x={node.x} y={node.y} className={textClass}>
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
