from fastapi import FastAPI, WebSocket
import asyncio
import cv2
from PIL import Image
import io
import gzip

app = FastAPI()

video_path = "images/test_video_720_1280_30fps.mp4"

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    cap = cv2.VideoCapture(video_path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)  # Loop video
            continue
        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        img = Image.fromarray(frame_rgb)
        # Resize to NES resolution 256x240
        img = img.resize((256, 240), Image.BILINEAR)
        buf = io.BytesIO()
        img.save(buf, format='PNG')
        png_bytes = buf.getvalue()
        gzipped_bytes = gzip.compress(png_bytes)
        await websocket.send_bytes(gzipped_bytes)
        await asyncio.sleep(1 / fps)
    cap.release()