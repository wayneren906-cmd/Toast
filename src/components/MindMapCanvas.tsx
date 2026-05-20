"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { calculateLayout, type LayoutNode } from "@/lib/layout";
import type { MindMapNode } from "@/types";
import { ZoomControls } from "./ZoomControls";

interface MindMapCanvasProps {
  title: string;
  root: MindMapNode;
  fullscreen?: boolean;
}

const NODE_RADIUS = 22;
const MIN_ZOOM = 0.15;
const MAX_ZOOM = 2.5;

export function MindMapCanvas({ root }: MindMapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [nodes, setNodes] = useState<Map<string, LayoutNode>>(new Map());
  const isDragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const animFrame = useRef<number>(0);

  // Recalculate layout on data change
  useEffect(() => {
    const w = containerRef.current?.clientWidth || 1200;
    const h = containerRef.current?.clientHeight || 700;
    const layoutNodes = calculateLayout(root, w, h);
    setNodes(layoutNodes);
    setOffset({ x: 0, y: 0 });
    setZoom(1);
  }, [root]);

  // Render loop
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = container.clientWidth;
    const h = container.clientHeight;

    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Apply camera transform
    ctx.save();
    ctx.translate(w / 2 + offset.x, h / 2 + offset.y);
    ctx.scale(zoom, zoom);

    // Draw connections
    ctx.strokeStyle = "#d0d0d0";
    ctx.lineWidth = 1.5 / zoom;
    nodes.forEach((node) => {
      node.children.forEach((childId) => {
        const child = nodes.get(childId);
        if (child) {
          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(child.x, child.y);
          ctx.stroke();
        }
      });
    });

    // Draw nodes
    nodes.forEach((node, id) => {
      const isHovered = id === hoveredNode;

      // Node circle
      ctx.beginPath();
      ctx.arc(node.x, node.y, NODE_RADIUS / zoom, 0, Math.PI * 2);

      if (id === "root") {
        ctx.fillStyle = "#1a1a1a";
        ctx.fill();
      } else {
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.strokeStyle = isHovered ? "#007aff" : "#e0e0e0";
        ctx.lineWidth = isHovered ? 2 / zoom : 0.5 / zoom;
        ctx.stroke();
      }

      // Text
      const fontSize = id === "root" ? 13 : 12;
      ctx.fillStyle = id === "root" ? "#fff" : isHovered ? "#007aff" : "#333";
      ctx.font = `${isHovered ? "600" : "500"} ${fontSize / zoom}px Inter, Noto Sans SC, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const maxWidth = 90 / zoom;
      const text = node.text.length > 8 ? node.text.slice(0, 7) + "…" : node.text;
      ctx.fillText(text, node.x, node.y);
    });

    ctx.restore();
    animFrame.current = requestAnimationFrame(render);
  }, [nodes, zoom, offset, hoveredNode]);

  useEffect(() => {
    animFrame.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animFrame.current);
  }, [render]);

  // Mouse handlers
  const screenToWorld = (sx: number, sy: number): { wx: number; wy: number } => {
    const container = containerRef.current;
    if (!container) return { wx: 0, wy: 0 };
    const rect = container.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    return {
      wx: (sx - rect.left - cx - offset.x) / zoom,
      wy: (sy - rect.top - cy - offset.y) / zoom,
    };
  };

  const findNodeAt = (wx: number, wy: number): string | null => {
    for (const [id, node] of nodes) {
      const dx = wx - node.x;
      const dy = wy - node.y;
      if (Math.sqrt(dx * dx + dy * dy) < NODE_RADIUS / zoom) {
        return id;
      }
    }
    return null;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    lastMouse.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const { wx, wy } = screenToWorld(e.clientX, e.clientY);

    if (isDragging.current) {
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      setOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      lastMouse.current = { x: e.clientX, y: e.clientY };
    } else {
      const nodeId = findNodeAt(wx, wy);
      setHoveredNode(nodeId);
    }
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((prev) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev + delta)));
  };

  const handleZoomIn = () => setZoom((prev) => Math.min(MAX_ZOOM, prev + 0.2));
  const handleZoomOut = () => setZoom((prev) => Math.max(MIN_ZOOM, prev - 0.2));

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-white">
      <canvas
        ref={canvasRef}
        className="block cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      />
      <ZoomControls zoom={zoom} onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} />
    </div>
  );
}
