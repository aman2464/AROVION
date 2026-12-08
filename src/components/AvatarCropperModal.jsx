import { useRef, useState } from "react";
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RefreshCcw,
  Check,
  Loader2,
  Move,
} from "lucide-react";

const VIEWPORT = 260;
const OUTPUT_SIZE = 320;

export default function AvatarCropperModal({
  imageSrc,
  saving = false,
  onCancel,
  onConfirm,
}) {
  const imgRef = useRef(null);
  const dragStartRef = useRef(null);

  const [imgSize, setImgSize] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const baseScale =
    imgSize.w > 0 && imgSize.h > 0
      ? Math.max(VIEWPORT / imgSize.w, VIEWPORT / imgSize.h)
      : 1;

  const clampOffset = (nextX, nextY, nextZoom = zoom, nextRot = rotation) => {
    if (!imgSize.w || !imgSize.h) return { x: 0, y: 0 };
    const isSideways = nextRot % 180 !== 0;
    const effW = (isSideways ? imgSize.h : imgSize.w) * baseScale * nextZoom;
    const effH = (isSideways ? imgSize.w : imgSize.h) * baseScale * nextZoom;
    const maxX = Math.max(0, (effW - VIEWPORT) / 2);
    const maxY = Math.max(0, (effH - VIEWPORT) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, nextX)),
      y: Math.min(maxY, Math.max(-maxY, nextY)),
    };
  };

  const handleImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    setImgSize({ w: naturalWidth, h: naturalHeight });
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(
      clampOffset(
        dragStartRef.current.startX + dx,
        dragStartRef.current.startY + dy
      )
    );
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleZoomChange = (nextZoom) => {
    const clampedZoom = Math.min(3, Math.max(1, Number(nextZoom)));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom, rotation));
  };

  const handleRotate = () => {
    const nextRot = (rotation + 90) % 360;
    setRotation(nextRot);
    setOffset((prev) => clampOffset(prev.x, prev.y, zoom, nextRot));
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleSaveCrop = () => {
    if (!imgRef.current || !imgSize.w) return;
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext("2d");

    const ratio = OUTPUT_SIZE / VIEWPORT;
    const drawW = imgSize.w * baseScale;
    const drawH = imgSize.h * baseScale;

    ctx.fillStyle = "#04091a";
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    ctx.save();
    ctx.translate(
      OUTPUT_SIZE / 2 + offset.x * ratio,
      OUTPUT_SIZE / 2 + offset.y * ratio
    );
    ctx.scale(zoom * ratio, zoom * ratio);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(imgRef.current, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    const croppedDataUrl = canvas.toDataURL("image/jpeg", 0.86);
    onConfirm(croppedDataUrl);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#0f172a] border border-white/15 rounded-3xl p-6 shadow-2xl text-white">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-extrabold">Crop Profile Photo</h3>
            <p className="text-xs text-slate-400">
              Drag to center your face and adjust zoom
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Circular Interactive Crop Viewport */}
        <div className="flex flex-col items-center mb-5">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: VIEWPORT, height: VIEWPORT }}
            className={`relative rounded-full overflow-hidden border-4 border-amber-400/90 shadow-2xl bg-slate-950 touch-none select-none ${
              dragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Crop preview"
              draggable={false}
              onLoad={handleImageLoad}
              style={{
                width: imgSize.w ? `${imgSize.w * baseScale}px` : "auto",
                height: imgSize.h ? `${imgSize.h * baseScale}px` : "auto",
                maxWidth: "none",
                transform: `translate(${offset.x}px, ${offset.y}px) translate(-50%, -50%) scale(${zoom}) rotate(${rotation}deg)`,
              }}
              className="absolute left-1/2 top-1/2 pointer-events-none select-none"
            />

            {/* Subtle Alignment Guide Crosshair */}
            <div className="absolute inset-0 pointer-events-none border border-white/20 rounded-full" />
            <div className="absolute inset-x-0 top-1/2 h-px bg-white/15 pointer-events-none" />
            <div className="absolute inset-y-0 left-1/2 w-px bg-white/15 pointer-events-none" />
          </div>

          <span className="mt-2.5 text-[11px] text-slate-400 flex items-center gap-1.5">
            <Move className="w-3.5 h-3.5 text-amber-400" /> Drag photo to reposition
          </span>
        </div>

        {/* Zoom Slider */}
        <div className="bg-slate-950/80 border border-white/10 rounded-2xl p-3.5 mb-4 space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleZoomChange(zoom - 0.15)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <input
              type="range"
              min="1"
              max="3"
              step="0.02"
              value={zoom}
              onChange={(e) => handleZoomChange(e.target.value)}
              className="flex-1 accent-emerald-400 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => handleZoomChange(zoom + 0.15)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono text-emerald-400 w-10 text-right">
              {zoom.toFixed(1)}x
            </span>
          </div>

          {/* Rotate & Reset Buttons */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleRotate}
              className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5 text-amber-400" /> Rotate 90°
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RefreshCcw className="w-3.5 h-3.5 text-sky-400" /> Reset
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveCrop}
            disabled={saving || !imgSize.w}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-emerald-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Check className="w-4 h-4 stroke-[3]" /> Save Photo
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}