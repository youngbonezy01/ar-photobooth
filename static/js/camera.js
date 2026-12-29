const SVG_NS = "http://www.w3.org/2000/svg";

const video = document.getElementById("camera-feed");
const previewVideo = document.getElementById("preview-video");
const captureCanvas = document.getElementById("capture-canvas");

let mediaStream = null;
let irisHole, flashRect;

// Every capture (a full set, or one retake) takes a run number. cancelCapture()
// bumps the number, so a countdown that is still running notices it has been
// replaced or cancelled and stops, instead of snapping a photo later.
let captureRunId = 0;
function startCaptureRun() { return ++captureRunId; }
function cancelCapture() { captureRunId++; }

// If Ambient Magic is switched ON (its state lives in ai-props.js), restart the
// scene detection on whichever video is now showing.

// "user" = front camera, "environment" = rear camera
let cameraFacing = "user";
let cameraRequest = null;   // the camera request in progress, so we never open two
let cameraSwitching = null; // set while flipping between cameras

function openStream(video) {
  return navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 960 }, height: { ideal: 720 }, ...video },
    audio: false,
  });
}

async function getStream() {
  if (mediaStream && mediaStream.getVideoTracks()[0].readyState === "live") return mediaStream;
  if (!cameraRequest) {
    cameraRequest = openStream({ facingMode: cameraFacing }).finally(() => { cameraRequest = null; });
  }
  mediaStream = await cameraRequest;
  return mediaStream;
}

// Puts the stream on a <video>, forces it to play, then starts the AR overlay.
function showStream(videoEl, canvasId) {
  videoEl.srcObject = mediaStream;
  const play = () => videoEl.play().catch(() => {});
  videoEl.onloadedmetadata = play;
  play();

  // Only the front camera is mirrored
  const rear = cameraFacing === "environment";
  document.body.classList.toggle("rear-camera", rear);
  if (typeof cameraStickers !== "undefined" && cameraStickers) cameraStickers.flipPointerX = !rear;

  applyLiveFilter();
  const canvas = document.getElementById(canvasId);
  if (canvas) startARLoop(videoEl, canvas);
}

async function startPreviewCamera() {
  try {
    await getStream();
    showStream(previewVideo, "ar-overlay-preview");
    document.getElementById("camera-error").hidden = true;
  } catch (err) {
    console.error("Camera preview error:", err);
    document.getElementById("camera-error").hidden = false;
  }
}

async function startCamera() {
  try {
    await getStream();
    showStream(video, "ar-overlay-capture");
    document.getElementById("camera-error").hidden = true;
    return true;
  } catch (err) {
    console.error("Camera error:", err);
    document.getElementById("camera-error").hidden = false;
    return false;
  }
}

// Start the preview only after every script has loaded (it needs startARLoop)
document.addEventListener("DOMContentLoaded", startPreviewCamera);

function stopCamera() {
  // Stop the AR loop FIRST so it isn't left running on a dead stream
  stopARLoop();
  if (mediaStream) {
    mediaStream.getTracks().forEach((t) => t.stop());
    mediaStream = null;
  }
}

/* -------- front / rear camera switch -------- */
async function getCameras() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((d) => d.kind === "videoinput");
}

// Tells the person why nothing changed, then puts the label back
function flipMessage(text) {
  document.querySelectorAll(".flip-cam").forEach((b) => {
    b.textContent = text;
    setTimeout(() => { b.textContent = "Switch camera"; }, 2000);
  });
}

async function switchCamera() {
  if (cameraSwitching) return;
  if (!mediaStream) return flipMessage("Camera not ready");
  cameraSwitching = (async () => {
    const settings = mediaStream.getVideoTracks()[0].getSettings();
    const cameras = await getCameras();
    if (!settings.facingMode && cameras.length < 2) return flipMessage("Only one camera found");
    const oldFacing = cameraFacing;
    stopCamera(); // phones need the old camera closed before opening the other
    try {
      if (settings.facingMode) {
        // phones and tablets
        cameraFacing = oldFacing === "user" ? "environment" : "user";
        mediaStream = await openStream({ facingMode: { exact: cameraFacing } });
      } else {
        // computers with more than one webcam: go to the next one
        const i = cameras.findIndex((c) => c.deviceId === settings.deviceId);
        const next = cameras[(i + 1) % cameras.length];
        mediaStream = await openStream({ deviceId: { exact: next.deviceId } });
      }
    } catch (err) {
      console.error("Could not switch camera:", err);
      cameraFacing = oldFacing;
      flipMessage("Could not switch");
    }
    const capturing = document.getElementById("screen-capture").classList.contains("active");
    await (capturing ? startCamera() : startPreviewCamera());
  })();
  try { await cameraSwitching; } finally { cameraSwitching = null; }
}

document.querySelectorAll(".flip-cam").forEach((b) => b.addEventListener("click", switchCamera));

// 👇 Apply filter to BOTH the preview and the capture video
function applyLiveFilter() {
  const filterCss = getFilterById(state.filterId).css;
  if (video) video.style.filter = filterCss;
  if (previewVideo) previewVideo.style.filter = filterCss;
}

document.getElementById('filter-grid').addEventListener('click', () => {
  setTimeout(applyLiveFilter, 10);
});

/* -------- shot progress dots -------- */
function buildShotProgressDots() {
  const wrap = document.getElementById("shot-progress");
  wrap.innerHTML = "";
  for (let i = 0; i < state.totalShots; i++) {
    const d = document.createElement("span");
    d.className = "dot";
    wrap.appendChild(d);
  }
  updateShotProgressDots();
}

function updateShotProgressDots() {
  const dots = document.querySelectorAll("#shot-progress .dot");
  dots.forEach((d, i) => {
    d.classList.remove("done", "current");
    if (i < state.currentShotIndex) d.classList.add("done");
    else if (i === state.currentShotIndex) d.classList.add("current");
  });
}

/* -------- aperture (signature iris countdown) -------- */
function buildAperture() {
  const group = document.getElementById("aperture-blades");
  group.innerHTML = "";

  const defs = document.createElementNS(SVG_NS, "defs");
  const mask = document.createElementNS(SVG_NS, "mask");
  mask.setAttribute("id", "iris-mask");

  const maskBg = document.createElementNS(SVG_NS, "rect");
  maskBg.setAttribute("width", "200");
  maskBg.setAttribute("height", "200");
  maskBg.setAttribute("fill", "white");

  irisHole = document.createElementNS(SVG_NS, "circle");
  irisHole.setAttribute("cx", "100");
  irisHole.setAttribute("cy", "100");
  irisHole.setAttribute("r", "150");
  irisHole.setAttribute("fill", "black");

  mask.appendChild(maskBg);
  mask.appendChild(irisHole);
  defs.appendChild(mask);
  group.appendChild(defs);

  const cover = document.createElementNS(SVG_NS, "rect");
  cover.setAttribute("width", "200");
  cover.setAttribute("height", "200");
  cover.setAttribute("fill", "rgba(20,14,10,0.58)");
  cover.setAttribute("mask", "url(#iris-mask)");
  group.appendChild(cover);

  for (let i = 0; i < 8; i++) {
    const angle = ((i * 45) * Math.PI) / 180;
    const line = document.createElementNS(SVG_NS, "line");
    line.setAttribute("x1", "100");
    line.setAttribute("y1", "100");
    line.setAttribute("x2", 100 + Math.cos(angle) * 96);
    line.setAttribute("y2", 100 + Math.sin(angle) * 96);
    line.setAttribute("stroke", "rgba(255,255,255,0.14)");
    line.setAttribute("stroke-width", "1");
    group.appendChild(line);
  }

  const text = document.createElementNS(SVG_NS, "text");
  text.setAttribute("id", "iris-countdown");
  text.setAttribute("x", "100");
  text.setAttribute("y", "114");
  text.setAttribute("text-anchor", "middle");
  text.setAttribute("font-size", "42");
  text.setAttribute("fill", "white");
  text.setAttribute("font-family", "'Cormorant Garamond', serif");
  text.setAttribute("opacity", "0");
  group.appendChild(text);

  flashRect = document.createElementNS(SVG_NS, "rect");
  flashRect.setAttribute("width", "200");
  flashRect.setAttribute("height", "200");
  flashRect.setAttribute("fill", "white");
  flashRect.setAttribute("opacity", "0");
  group.appendChild(flashRect);
}

function setIrisRadius(r, ms = 280) {
  irisHole.style.transition = `r ${ms}ms ease`;
  irisHole.setAttribute("r", r);
}

function setCountdownText(t) {
  const el = document.getElementById("iris-countdown");
  if (t === "") {
    el.setAttribute("opacity", "0");
    return;
  }
  el.textContent = t;
  el.setAttribute("opacity", "0.9");
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function flashShutter() {
  return new Promise((resolve) => {
    flashRect.style.transition = "opacity 60ms ease";
    flashRect.setAttribute("opacity", "0.85");
    setTimeout(() => {
      flashRect.style.transition = "opacity 240ms ease";
      flashRect.setAttribute("opacity", "0");
      setTimeout(resolve, 240);
    }, 60);
  });
}

// Grabs ONE frame from the camera. The filter applies to the video, not to AR effects.
function captureFrame() {
  const w = video.videoWidth || 960;
  const h = video.videoHeight || 720;
  captureCanvas.width = w;
  captureCanvas.height = h;
  const ctx = captureCanvas.getContext("2d");

  ctx.save();
  ctx.filter = getFilterById(state.filterId).css;
  if (cameraFacing !== "environment") { // mirror the front camera only
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }

  ctx.drawImage(video, 0, 0, w, h);

  const arCanvas = document.getElementById("ar-overlay-capture");
  if (arCanvas) {
    ctx.filter = "none"; // filter the camera only, so effects keep their colors
    ctx.drawImage(arCanvas, 0, 0, w, h);
  }

  ctx.restore();
  if (Fisheye.on) ctx.drawImage(Fisheye.render(captureCanvas), 0, 0); // bend the lens
  drawFilterEffect(ctx, w, h);

  return captureCanvas.toDataURL("image/jpeg", 0.92);
}

// Runs one countdown and snaps one photo. Returns the photo, or null if this
// run was cancelled (Cancel pressed, booth left) before the photo was taken.
async function runCountdownAndCapture(runId) {
  setIrisRadius(150, 10);
  setCountdownText("");

  const steps = [];
  for (let s = state.timerSeconds; s >= 1; s--) steps.push(s);

  for (let i = 0; i < steps.length; i++) {
    const n = steps[i];
    setCountdownText(n);
    const progress = (i + 1) / steps.length;
    const r = Math.max(150 - progress * 138, 12);
    setIrisRadius(r, 900);
    await wait(1000);
    if (runId !== captureRunId) return null;
  }

  setCountdownText("");
  setIrisRadius(4, 120);
  await wait(120);
  if (runId !== captureRunId) return null;

  if (cameraSwitching) { // don't snap a blank frame mid-switch
    await cameraSwitching;
    await wait(500);
    if (runId !== captureRunId) return null;
  }

  // 1. Turn ON the flash
  const stopFlash = await startFlash();
  
  // 2. Capture the frame while the light is ON
  const dataUrl = captureFrame();
  
  // 3. Play the visual shutter animation WHILE the light is still ON
  await flashShutter();
  
  // 4. NOW turn OFF the flash (the camera will adjust, but the shutter animation masks it)
  await stopFlash();
  
  // 5. CRITICAL: Ensure the video is playing. Toggling the torch or screen brightness 
  // can sometimes cause the browser to pause the <video> element on certain devices.
  if (video.paused) {
    video.play().catch(() => {});
  }

  setIrisRadius(150, 10);
  return dataUrl;
}

/* ---- flash: rear camera uses the torch, front camera lights up the screen ---- */
let flashOn = false;
document.getElementById("flash-btn").addEventListener("click", (e) => {
  flashOn = !flashOn;
  e.target.textContent = flashOn ? "Flash: on" : "Flash: off";
});

// Turns the light on and gives back a function that turns it off again.
async function startFlash() {
  if (!flashOn) return async () => {};

  // STEP 1: Try hardware torch (Works on Android & iOS 17.3+)
  if (cameraFacing === "environment") {
    const track = mediaStream.getVideoTracks()[0];
    const capabilities = track.getCapabilities ? track.getCapabilities() : {};
    
    if (capabilities.torch) {
      try {
        await track.applyConstraints({ advanced: [{ torch: true }] });
        await wait(700); // Let the flash illuminate the scene
        
        // Return an async function so we can wait for the camera to adjust after turning it off
        return async () => {
          await track.applyConstraints({ advanced: [{ torch: false }] }).catch(() => {});
          await wait(300); // Give the sensor a moment to adjust back to normal exposure
        };
      } catch (e) {
        console.warn("Hardware torch failed, falling back:", e);
      }
    } else {
      // STEP 2: Software fallback for older iOS: Try to boost exposure
      try {
        await track.applyConstraints({ 
          advanced: [{ exposureMode: 'continuous' }, { exposureCompensation: 2.0 }] 
        }).catch(() => {});
        await wait(700);
        return async () => {
          await track.applyConstraints({ advanced: [{ exposureCompensation: 0 }] }).catch(() => {});
          await wait(300);
        };
      } catch (e) {
        console.warn("Exposure boost failed:", e);
      }
    }
  }

  // STEP 3: Ultimate fallback: Screen flash + haptic feedback
  // NOTE: We use #fff6ec (off-white) instead of pure #FFFFFF. Pure white can blind the 
  // camera sensor, causing it to drop exposure to zero and freeze the video feed.
  const light = document.createElement("div");
  light.style.cssText = "position:fixed; inset:0; background:#fff6ec; z-index:99999; pointer-events:none;";
  document.body.appendChild(light);
  
  if (navigator.vibrate) navigator.vibrate(50);

  await wait(700); 
  return async () => {
    light.remove();
    await wait(300); // Let camera adjust
  };
}

// Takes the whole set of shots. Returns true when finished, false if cancelled.
async function runShotSequence() {
  const runId = startCaptureRun();
  me().shots = [];
  state.currentShotIndex = 0;
  document.getElementById("total-shots").textContent = state.totalShots;
  buildShotProgressDots();
  applyLiveFilter();

  for (let i = 0; i < state.totalShots; i++) {
    state.currentShotIndex = i;
    document.getElementById("current-shot").textContent = i + 1;
    updateShotProgressDots();

    const shot = await runCountdownAndCapture(runId);
    if (shot === null) return false;
    me().shots.push(shot);

    await wait(400);
    if (runId !== captureRunId) return false;
  }
  state.currentShotIndex = state.totalShots;
  updateShotProgressDots();
  return true;
}