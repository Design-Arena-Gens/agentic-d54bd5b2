"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type RecordState = "idle" | "recording" | "processing" | "done";

export default function Page() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [state, setState] = useState<RecordState>("idle");
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const WIDTH = 1280;
  const HEIGHT = 720;
  const DURATION_MS = 6000; // 6 seconds
  const FPS = 30;

  const drawScene = useCallback((ctx: CanvasRenderingContext2D, t: number) => {
    // t in seconds
    // Background sky
    ctx.fillStyle = "#87CEEB"; // sky blue
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Distant buildings (parallax)
    const rand = (seed: number) => {
      const x = Math.sin(seed * 9999.1337) * 10000;
      return x - Math.floor(x);
    };

    const drawBuildings = (offset: number, baseY: number, color: string, scale: number) => {
      ctx.fillStyle = color;
      const count = 20;
      for (let i = -2; i < count; i++) {
        const w = 60 + rand(i * 7.1) * 120 * scale;
        const h = 80 + rand(i * 3.3) * 220 * scale;
        const gap = 40 * scale;
        const x = (i * (w + gap) - (offset % (w + gap)));
        const y = baseY - h;
        ctx.fillRect(x, y, w, h);
        // windows
        ctx.fillStyle = "rgba(255,255,255,0.1)";
        const cols = Math.max(2, Math.floor(w / 30));
        const rows = Math.max(2, Math.floor(h / 40));
        const cellW = w / cols;
        const cellH = h / rows;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if ((r + c) % 2 === 0) {
              ctx.fillRect(x + c * cellW + 6, y + r * cellH + 6, cellW - 12, cellH - 12);
            }
          }
        }
        ctx.fillStyle = color;
      }
    };

    // Parallax movement based on time
    drawBuildings(t * 30, HEIGHT * 0.5, "#6b7280", 1.2);
    drawBuildings(t * 60, HEIGHT * 0.6, "#4b5563", 1.0);

    // Road
    ctx.fillStyle = "#2f2f2f";
    ctx.fillRect(0, HEIGHT * 0.65, WIDTH, HEIGHT * 0.35);

    // Lane markings
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 6;
    ctx.setLineDash([40, 30]);
    ctx.beginPath();
    ctx.moveTo(0, HEIGHT * 0.825);
    ctx.lineTo(WIDTH, HEIGHT * 0.825);
    ctx.stroke();
    ctx.setLineDash([]);

    // Sidewalk
    ctx.fillStyle = "#9ca3af";
    ctx.fillRect(0, HEIGHT * 0.62, WIDTH, 6);

    // Sun
    ctx.beginPath();
    ctx.fillStyle = "#fde68a";
    ctx.arc(WIDTH - 120, 120, 60, 0, Math.PI * 2);
    ctx.fill();

    // Dog running
    const trackY = HEIGHT * 0.8;
    const speedPxPerSec = 220; // dog speed
    const dogX = (t * speedPxPerSec) % (WIDTH + 300) - 150; // loop across screen

    const legPhase = t * 8 * Math.PI; // controls leg swing

    const drawDog = (x: number, y: number, scale: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      // shadow
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath();
      ctx.ellipse(0, 30, 60, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tail (wagging)
      const tailAngle = Math.sin(t * 10) * 0.4 + 0.6;
      ctx.save();
      ctx.translate(-58, -18);
      ctx.rotate(-tailAngle);
      ctx.fillStyle = "#8b5e34";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-28, -8, -50, 0);
      ctx.quadraticCurveTo(-20, 12, 0, 0);
      ctx.fill();
      ctx.restore();

      // Body
      ctx.fillStyle = "#a47148";
      ctx.beginPath();
      const bodyW = 120; const bodyH = 48; const r = 20;
      ctx.moveTo(-bodyW/2 + r, -bodyH/2);
      ctx.lineTo(bodyW/2 - r, -bodyH/2);
      ctx.quadraticCurveTo(bodyW/2, -bodyH/2, bodyW/2, -bodyH/2 + r);
      ctx.lineTo(bodyW/2, bodyH/2 - r);
      ctx.quadraticCurveTo(bodyW/2, bodyH/2, bodyW/2 - r, bodyH/2);
      ctx.lineTo(-bodyW/2 + r, bodyH/2);
      ctx.quadraticCurveTo(-bodyW/2, bodyH/2, -bodyW/2, bodyH/2 - r);
      ctx.lineTo(-bodyW/2, -bodyH/2 + r);
      ctx.quadraticCurveTo(-bodyW/2, -bodyH/2, -bodyW/2 + r, -bodyH/2);
      ctx.fill();

      // Head
      ctx.fillStyle = "#8b5e34";
      ctx.beginPath();
      ctx.ellipse(70, -18, 28, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ear
      ctx.fillStyle = "#704225";
      ctx.beginPath();
      ctx.moveTo(76, -38);
      ctx.lineTo(62, -60 - Math.sin(t * 12) * 4);
      ctx.lineTo(54, -34);
      ctx.closePath();
      ctx.fill();

      // Eye
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(84, -20, 3, 0, Math.PI * 2);
      ctx.fill();

      // Nose
      ctx.beginPath();
      ctx.arc(98, -12, 4, 0, Math.PI * 2);
      ctx.fill();

      // Legs (front/back pairs with opposing phase)
      const baseY = 20;
      const stride = 16;
      const lenUpper = 26;
      const lenLower = 26;

      const drawLeg = (offsetX: number, phase: number) => {
        const hipX = offsetX;
        const hipY = baseY - 10;
        const swing = Math.sin(legPhase + phase) * 0.8;
        const kneeX = hipX + Math.sin(swing) * stride;
        const kneeY = hipY + Math.abs(Math.cos(swing)) * 10 + lenUpper;
        const ankleX = kneeX + Math.sin(swing + 0.6) * (stride * 0.7);
        const ankleY = kneeY + lenLower;

        ctx.strokeStyle = "#5b3a22";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";

        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.lineTo(kneeX, kneeY);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(kneeX, kneeY);
        ctx.lineTo(ankleX, ankleY);
        ctx.stroke();

        // paw
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(ankleX - 6, ankleY + 2);
        ctx.lineTo(ankleX + 6, ankleY + 2);
        ctx.stroke();
      };

      // Back legs
      drawLeg(-30, 0);
      drawLeg(-10, Math.PI);
      // Front legs
      drawLeg(40, Math.PI);
      drawLeg(20, 0);

      ctx.restore();
    };

    drawDog(dogX, trackY - 40, 1.0);
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);
    setVideoUrl(null);
    setState("recording");

    const canvas = canvasRef.current;
    if (!canvas) return;

    // Ensure canvas has correct size
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("????? ????? ???? ?????.");
      setState("idle");
      return;
    }

    // Prepare animation loop
    const startTs = performance.now();
    let rafId = 0;

    const animate = () => {
      const now = performance.now();
      const elapsedMs = now - startTs;
      const t = elapsedMs / 1000;
      drawScene(ctx, t);
      if (elapsedMs < DURATION_MS && state === "recording") {
        rafId = requestAnimationFrame(animate);
      }
    };

    // Recorder
    const stream = (canvas as HTMLCanvasElement).captureStream(FPS);

    const pickMime = () => {
      const candidates = [
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm"
      ];
      for (const type of candidates) {
        if (MediaRecorder.isTypeSupported(type)) return type;
      }
      return "";
    };

    const mimeType = pickMime();
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    } catch (e) {
      setError("??????? ?? ???? ????? WebM.");
      setState("idle");
      return;
    }

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      setState("processing");
      const blob = new Blob(chunks, { type: mimeType || "video/webm" });
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
      if (videoRef.current) {
        videoRef.current.src = url;
      }
      setState("done");
    };

    recorder.start(Math.floor(1000 / FPS));
    animate();

    setTimeout(() => {
      if (state === "recording") {
        recorder.stop();
        cancelAnimationFrame(rafId);
      }
    }, DURATION_MS + 50);
  }, [DURATION_MS, FPS, drawScene, state]);

  const resetAll = useCallback(() => {
    setVideoUrl(null);
    setError(null);
    setState("idle");
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.removeAttribute("src");
      videoRef.current.load();
    }
  }, []);

  useEffect(() => {
    // Prepaint initial frame
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");
    if (ctx) drawScene(ctx, 0);
  }, [drawScene]);

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 900 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>????? ?????: ??? ???? ?? ??????</h1>
        <p style={{ marginTop: 8, color: "#cbd5e1" }}>??????? ????? WebM ???? ???? ??????.</p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 16, marginTop: 16 }}>
          <canvas ref={canvasRef} style={{ width: "100%", borderRadius: 12, background: "#222" }} />

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button
              onClick={startRecording}
              disabled={state === "recording"}
              style={{
                padding: "10px 16px",
                background: state === "recording" ? "#334155" : "#16a34a",
                color: "white",
                border: "none",
                borderRadius: 8,
                cursor: state === "recording" ? "not-allowed" : "pointer",
                fontSize: 16,
                fontWeight: 600
              }}
            >{state === "recording" ? "???? ????????" : "????? ???????"}</button>

            <button
              onClick={resetAll}
              disabled={state === "recording"}
              style={{
                padding: "10px 16px",
                background: "#475569",
                color: "white",
                border: "none",
                borderRadius: 8,
                cursor: state === "recording" ? "not-allowed" : "pointer",
                fontSize: 16,
                fontWeight: 600
              }}
            >????? ????????</button>

            {videoUrl && (
              <a
                href={videoUrl}
                download="dog-running.webm"
                style={{
                  padding: "10px 16px",
                  background: "#0ea5e9",
                  color: "white",
                  borderRadius: 8,
                  fontSize: 16,
                  fontWeight: 600,
                  textDecoration: "none"
                }}
              >????? ???????</a>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8 }}>
            <label style={{ color: "#cbd5e1", fontWeight: 600 }}>?????? ???????:</label>
            <video ref={videoRef} controls playsInline style={{ width: "100%", borderRadius: 12, background: "#111" }} />
          </div>

          {state === "processing" && (
            <div style={{ color: "#fbbf24" }}>???? ????? ??????</div>
          )}
          {error && (
            <div style={{ color: "#f87171" }}>{error}</div>
          )}
          <div style={{ color: "#94a3b8", fontSize: 14 }}>
            ??????: ??? ??????? ???????? MediaRecorder ??? ???? WebM ??? ?? ?????? ?? ?????????.
          </div>
        </div>
      </div>
    </main>
  );
}
