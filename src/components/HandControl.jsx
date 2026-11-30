import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Hand, X } from 'lucide-react';
import wasmLoaderUrl from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryUrl from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
import { HandInterpreter } from '../services/handGestures';

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

// Bones of the hand, as pairs of landmark indices, for the preview overlay.
const BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11],
  [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

const ZOOM_GAIN = 1.1;
const FLING_FRICTION = 0.94; // per 16 ms frame
const FLING_STOP = 0.02; // px/ms

// Acts on whatever is under the hand cursor, the way a mouse click would.
function clickAt(x, y) {
  const el = document.elementFromPoint(x, y);
  if (!el) return;
  const control = el.closest('button, a, label, input, select, [role="button"]');
  if (control) {
    control.focus?.();
    control.click();
    return;
  }
  // The map canvas listens for the full press-release-click sequence.
  ['mousedown', 'mouseup', 'click'].forEach((type) => {
    el.dispatchEvent(
      new MouseEvent(type, { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0 })
    );
  });
}

/**
 * Hand control: steer the globe with a bare hand in front of the webcam.
 * - Pinch and drag spins the globe; letting go throws it.
 * - A quick pinch clicks whatever the cursor is on.
 * - Two pinching hands moved apart or together zoom.
 * - Waving an open palm calls onWave().
 * Tracking runs in the browser (MediaPipe); no video leaves the device.
 */
export default function HandControl({ apiRef, onWave, leftPad = 0 }) {
  const [status, setStatus] = useState('off'); // off | loading | on | error
  const [error, setError] = useState('');
  const [handSeen, setHandSeen] = useState(false);

  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const cursorRef = useRef(null);
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const loopRef = useRef(0);
  const flingRef = useRef(0);
  const interpreterRef = useRef(null);
  const seenRef = useRef(false);
  const onWaveRef = useRef(onWave);
  onWaveRef.current = onWave;

  const stopFling = () => cancelAnimationFrame(flingRef.current);

  const fling = (vx, vy) => {
    stopFling();
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(40, now - last);
      last = now;
      const decay = FLING_FRICTION ** (dt / 16);
      vx *= decay;
      vy *= decay;
      if (Math.hypot(vx, vy) < FLING_STOP) return;
      apiRef.current?.panBy(vx * dt, vy * dt);
      flingRef.current = requestAnimationFrame(step);
    };
    flingRef.current = requestAnimationFrame(step);
  };

  // One frame of hands in, actions out. Also used directly by tests.
  const processFrame = useCallback((hands, now) => {
    if (!interpreterRef.current) interpreterRef.current = new HandInterpreter();
    const view = { width: window.innerWidth, height: window.innerHeight };
    const events = interpreterRef.current.update(hands, now, view);
    const api = apiRef.current;
    const cursor = cursorRef.current;

    events.forEach((e) => {
      switch (e.type) {
        case 'cursor':
          if (cursor) {
            cursor.style.opacity = e.visible ? '1' : '0';
            cursor.style.transform = `translate(${e.x}px, ${e.y}px)`;
            cursor.dataset.pinching = e.pinching ? 'true' : 'false';
          }
          if (e.visible !== seenRef.current) {
            seenRef.current = e.visible;
            setHandSeen(e.visible);
            api?.holdSpin(e.visible);
          }
          break;
        case 'drag':
          stopFling();
          api?.panBy(e.dx, e.dy);
          break;
        case 'release':
          fling(e.vx, e.vy);
          break;
        case 'zoom':
          stopFling();
          api?.zoomBy(e.delta * ZOOM_GAIN);
          break;
        case 'tap':
          if (cursor) {
            cursor.dataset.tap = 'true';
            setTimeout(() => {
              if (cursorRef.current) cursorRef.current.dataset.tap = 'false';
            }, 320);
          }
          clickAt(e.x, e.y);
          break;
        case 'wave':
          onWaveRef.current?.();
          break;
        default:
      }
    });
  }, [apiRef]);

  const drawHands = (hands) => {
    const canvas = overlayRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    if (canvas.width !== video.videoWidth) {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
    }
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hands.forEach((lm) => {
      ctx.strokeStyle = '#ffd699';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      BONES.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(lm[a].x * canvas.width, lm[a].y * canvas.height);
        ctx.lineTo(lm[b].x * canvas.width, lm[b].y * canvas.height);
        ctx.stroke();
      });
      ctx.fillStyle = '#ffffff';
      lm.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x * canvas.width, p.y * canvas.height, 5, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  };

  const stop = useCallback(() => {
    cancelAnimationFrame(loopRef.current);
    stopFling();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    if (interpreterRef.current) processFrame([], performance.now());
    interpreterRef.current = null;
    setStatus('off');
  }, [processFrame]);

  const start = async () => {
    setStatus('loading');
    setError('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-camera-api');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      video.srcObject = stream;
      await video.play();

      const { HandLandmarker } = await import('@mediapipe/tasks-vision');
      const fileset = { wasmLoaderPath: wasmLoaderUrl, wasmBinaryPath: wasmBinaryUrl };
      const options = (delegate) => ({
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
        runningMode: 'VIDEO',
        numHands: 2,
      });
      try {
        landmarkerRef.current = await HandLandmarker.createFromOptions(fileset, options('GPU'));
      } catch (gpuError) {
        landmarkerRef.current = await HandLandmarker.createFromOptions(fileset, options('CPU'));
      }

      interpreterRef.current = new HandInterpreter({
        aspect: (video.videoWidth || 640) / (video.videoHeight || 480),
      });
      setStatus('on');

      let lastVideoTime = -1;
      const loop = () => {
        const now = performance.now();
        if (landmarkerRef.current && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          const result = landmarkerRef.current.detectForVideo(video, now);
          const hands = result.landmarks || [];
          drawHands(hands);
          processFrame(hands, now);
        }
        loopRef.current = requestAnimationFrame(loop);
      };
      loopRef.current = requestAnimationFrame(loop);
    } catch (e) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      const denied = e?.name === 'NotAllowedError' || e?.name === 'SecurityError';
      const missing = e?.name === 'NotFoundError' || e?.message === 'no-camera-api';
      setError(
        denied
          ? 'Camera access is blocked. Allow the camera for this site in your browser, then try again.'
          : missing
          ? 'No camera was found on this device.'
          : 'Hand tracking could not start. Check your connection and try again.'
      );
      setStatus('error');
    }
  };

  useEffect(() => {
    // Lets automated tests drive the same pipeline with recorded hand frames, no camera needed.
    if (import.meta.env.DEV) window.__iwHandFeed = (hands) => processFrame(hands, performance.now());
    return () => {
      cancelAnimationFrame(loopRef.current);
      stopFling();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      landmarkerRef.current?.close();
    };
  }, [processFrame]);

  const active = status === 'on' || status === 'loading';

  return (
    <>
      <div className="iw-hand" style={{ left: `calc(50% + ${leftPad / 2}px)` }}>
        {!active && (
          <button type="button" className="iw-hand-toggle" onClick={start}>
            <Hand size={16} aria-hidden="true" />
            Control with your hand
          </button>
        )}

        <div className="iw-hand-card" hidden={!active}>
          <div className="iw-hand-preview">
            <video ref={videoRef} playsInline muted />
            <canvas ref={overlayRef} />
            <button type="button" className="iw-hand-close" aria-label="Turn off hand control" onClick={stop}>
              <X size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="iw-hand-status" aria-live="polite">
            {status === 'loading' && 'Starting the camera…'}
            {status === 'on' && !handSeen && 'Hold up one hand.'}
            {status === 'on' && handSeen && (
              <ul>
                <li>Pinch and drag to spin the globe.</li>
                <li>Pinch a person to visit them.</li>
                <li>Wave to say hello.</li>
              </ul>
            )}
          </div>
          <div className="iw-hand-note">Video stays on this device.</div>
        </div>

        {status === 'error' && (
          <div className="iw-hand-error" role="alert">
            {error}
          </div>
        )}
      </div>

      <div ref={cursorRef} className="iw-hand-cursor" aria-hidden="true" />
    </>
  );
}
