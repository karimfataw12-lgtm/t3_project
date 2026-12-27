import { useEffect, useRef, useState } from 'react';
import './SignatureModal.css';
import StoredImg from './StoredImg';

export default function SignatureModal({
  open,
  initialImageUrl = '',
  initialTyped = '',
  onClose,
  onApply,
}) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef(null);
  const [typed, setTyped] = useState(initialTyped);
  const [hasDrawing, setHasDrawing] = useState(false);
  const [blob, setBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    if (!open) return;
    setTyped(initialTyped || '');
    setHasDrawing(false);
    setBlob(null);
    setPreviewUrl(initialImageUrl || null);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * ratio;
    canvas.height = rect.height * ratio;
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111';
  }, [open, initialImageUrl, initialTyped]);

  function getPoint(e) {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function start(e) {
    e.preventDefault();
    drawingRef.current = true;
    lastPointRef.current = getPoint(e);
    canvasRef.current.setPointerCapture(e.pointerId);
  }

  function move(e) {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    const point = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    lastPointRef.current = point;
    if (!hasDrawing) setHasDrawing(true);
  }

  function end() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    canvasRef.current.toBlob((b) => {
      if (b) {
        setBlob(b);
        setPreviewUrl(URL.createObjectURL(b));
      }
    }, 'image/png');
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawing(false);
    setBlob(null);
    setPreviewUrl(null);
  }

  function handleApply() {
    onApply({ blob: hasDrawing ? blob : null, typed });
  }

  if (!open) return null;

  return (
    <div className="sigmodal-backdrop" onClick={onClose}>
      <div className="sigmodal" onClick={(e) => e.stopPropagation()}>
        <div className="sigmodal-head">
          <span className="sigmodal-title">Signature or mark</span>
          <button type="button" className="sigmodal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="sigmodal-body">
          <canvas
            ref={canvasRef}
            className="sigmodal-canvas"
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerLeave={end}
          />
          <p className="sigmodal-hint">Sign with your finger or stylus inside the box.</p>

          {previewUrl && (
            <div className="sigmodal-preview">
              <span className="sigmodal-preview-label">Preview</span>
              <StoredImg src={previewUrl} alt="Signature preview" className="sigmodal-preview-img" />
            </div>
          )}

          <label className="sigmodal-typed-label">
            Or type name (optional fallback)
            <input
              className="sigmodal-typed"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
          </label>
        </div>

        <div className="sigmodal-foot">
          <button type="button" className="sigmodal-btn sigmodal-btn-ghost" onClick={clearCanvas}>
            Clear
          </button>
          <div className="sigmodal-foot-right">
            <button type="button" className="sigmodal-btn sigmodal-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="sigmodal-btn sigmodal-btn-primary" onClick={handleApply}>
              Apply signature
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}