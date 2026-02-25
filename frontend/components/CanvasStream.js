'use client'

import { useRef, useEffect, useState } from "react";
import { decompressSync } from "fflate";

export default function CanvasStream({ wsUrl, showFps = false }) {
  const canvasRef = useRef(null);
  const frameRef = useRef(null);
  const [fps, setFps] = useState(0);

  useEffect(() => {
    const ws = new WebSocket(wsUrl);
    ws.binaryType = "arraybuffer";
    ws.onmessage = (event) => {
      try {
        const gzipped = new Uint8Array(event.data);
        const decompressed = decompressSync(gzipped);
        frameRef.current = decompressed.buffer;
      } catch (e) {
        console.error("Decompression failed", e);
        frameRef.current = event.data;
      }
    };
    let running = true;

    let lastTime = performance.now();
    let frameCount = 0;

    function draw() {
      if (frameRef.current && canvasRef.current) {
        const ctx = canvasRef.current.getContext("2d");
        const img = new window.Image();
        img.onload = () => {
          ctx.fillStyle = "blue";
          ctx.clearRect(0, 0, 1024, 960);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, 0, 0, 256, 240, 0, 0, 1024, 960);
        };
        img.src = URL.createObjectURL(new Blob([frameRef.current]));
        frameRef.current = null;
      }

      if (showFps) {
        frameCount++;
        const now = performance.now();
        if (now - lastTime >= 1000) {
          setFps(frameCount);
          frameCount = 0;
          lastTime = now;
        }
      }

      if (running) requestAnimationFrame(draw);
    }
    draw();
    return () => { running = false; ws.close(); };
  }, [wsUrl, showFps]);

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <canvas
        ref={canvasRef}
        width={1024}
        height={960}
        style={{ width: 1024, height: 960 }}
      />
      {showFps && (
        <div style={{
          position: 'absolute',
          top: 4,
          left: 4,
          background: 'rgba(0,0,0,0.7)',
          color: 'white',
          padding: '2px 8px',
          borderRadius: 4,
          fontSize: 14,
          zIndex: 10
        }}>
          FPS: {fps}
        </div>
      )}
    </div>
  );
}