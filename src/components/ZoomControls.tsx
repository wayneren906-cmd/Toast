"use client";

interface ZoomControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export function ZoomControls({ zoom, onZoomIn, onZoomOut }: ZoomControlsProps) {
  return (
    <div className="absolute bottom-4 right-4 flex gap-px bg-white rounded-[10px] shadow-[0_1px_4px_rgba(0,0,0,0.08)] overflow-hidden border-[0.5px] border-apple-border">
      <button onClick={onZoomOut} className="px-3 py-2 text-sm text-apple-black hover:bg-gray-50">
        −
      </button>
      <span className="px-1 py-2 text-[13px] text-[#888] bg-apple-gray">
        {Math.round(zoom * 100)}%
      </span>
      <button onClick={onZoomIn} className="px-3 py-2 text-sm text-apple-black hover:bg-gray-50">
        +
      </button>
    </div>
  );
}
