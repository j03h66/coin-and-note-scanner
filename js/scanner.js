// -----------------------------------------------------------------------
// 4. CAMERA, DRAG-AND-DROP & MULTI-IMAGE QUEUE HANDLERS
// -----------------------------------------------------------------------
async function startCamera() {
  try {
    stopCamera(false);
    const constraints = {
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1280 },
        height: { ideal: 1280 }
      },
      audio: false
    };
    activeStream = await navigator.mediaDevices.getUserMedia(constraints);
    const video = document.getElementById("cameraVideo");
    video.srcObject = activeStream;
    video.classList.remove("hidden");

    document.getElementById("previewImage").classList.add("hidden");
    document.getElementById("emptyViewportState").classList.add("hidden");
    document.getElementById("defaultInputControls").classList.add("hidden");
    document.getElementById("cameraActiveControls").classList.remove("hidden");
    document.getElementById("flipCameraBtn").classList.remove("hidden");
    document.getElementById("clearImageBtn").classList.add("hidden");
    document.getElementById("cameraQueueCount").textContent = queuedImages.length;

    document.getElementById("scannerStatusDot").className = "w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping";
    document.getElementById("scannerStatusText").textContent = "Live Camera Active";
  } catch (err) {
    showToast("Camera access unavailable or denied. You can upload photos or use a Demo Scan preset.", "error");
  }
}

function stopCamera(restorePreview = true) {
  if (activeStream) {
    activeStream.getTracks().forEach((track) => track.stop());
    activeStream = null;
  }
  const video = document.getElementById("cameraVideo");
  video.srcObject = null;
  video.classList.add("hidden");
  document.getElementById("cameraActiveControls").classList.add("hidden");
  document.getElementById("defaultInputControls").classList.remove("hidden");
  document.getElementById("flipCameraBtn").classList.add("hidden");

  if (restorePreview && queuedImages.length > 0) {
    selectQueuedImage(selectedQueueIndex);
  }
}

function toggleCameraFacing() {
  facingMode = facingMode === "environment" ? "user" : "environment";
  startCamera();
}

function resizeImageSourceToDataUrl(source, maxDim = 960, quality = 0.80) {
  const canvas = document.getElementById("captureCanvas");
  let width = source.videoWidth || source.naturalWidth || source.width;
  let height = source.videoHeight || source.naturalHeight || source.height;

  if (width > maxDim || height > maxDim) {
    if (width > height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

function capturePhotoFromVideo(keepCameraOpen = false) {
  const video = document.getElementById("cameraVideo");
  if (!video || !video.videoWidth) return;

  const dataUrl = resizeImageSourceToDataUrl(video, 960, 0.80);
  addImagesToQueue([{
    id: "cam-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
    dataUrl,
    base64: dataUrl.split(",")[1],
    mimeType: "image/jpeg",
    label: `Capture #${queuedImages.length + 1}`
  }], keepCameraOpen);

  if (keepCameraOpen) {
    document.getElementById("cameraQueueCount").textContent = queuedImages.length;
    showToast(`Snapped photo #${queuedImages.length} to queue!`, "success");
  } else {
    stopCamera(true);
    analyzeCurrentSpecimen();
  }
}

function handleDragOver(e) {
  e.preventDefault();
  document.getElementById("dropZoneStage").classList.add("ring-2", "ring-brass-400", "bg-royal-900/60");
}

function handleDragLeave(e) {
  e.preventDefault();
  document.getElementById("dropZoneStage").classList.remove("ring-2", "ring-brass-400", "bg-royal-900/60");
}

function handleDropFiles(e) {
  e.preventDefault();
  document.getElementById("dropZoneStage").classList.remove("ring-2", "ring-brass-400", "bg-royal-900/60");
  const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith("image/"));
  if (files.length > 0) {
    processFileList(files, queuedImages.length > 0);
  }
}

function handleImageUpload(event, append = false) {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;
  stopCamera(false);
  processFileList(files, append);
  event.target.value = "";
}

async function processFileList(files, append = false) {
  const MAX_BATCH = 12;
  const incoming = files.slice(0, MAX_BATCH);
  if (files.length > MAX_BATCH) {
    showToast(`Loaded first ${MAX_BATCH} photos (max ${MAX_BATCH} per batch).`, "info");
  }

  const decodeFile = (file) =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const compressedDataUrl = resizeImageSourceToDataUrl(img, 960, 0.80);
          resolve({
            id: "up-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
            dataUrl: compressedDataUrl,
            base64: compressedDataUrl.split(",")[1],
            mimeType: "image/jpeg",
            label: file.name
          });
        };
        img.onerror = () => resolve(null);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });

  const processed = (await Promise.all(incoming.map(decodeFile))).filter(Boolean);
  if (!processed.length) {
    showToast("Could not decode image files. Please use JPG, PNG, or WEBP.", "error");
    return;
  }

  if (!append) {
    queuedImages = [];
  }
  addImagesToQueue(processed, false);
  showToast(
    processed.length > 1
      ? `${processed.length} photos compressed & queued! Click 'Identify & Valuate' to scan all.`
      : "Photo compressed & ready! Click 'Identify & Valuate Specimen'.",
    "info"
  );
}

function addImagesToQueue(items, stayInCamera = false) {
  queuedImages.push(...items);
  selectedQueueIndex = queuedImages.length - 1;
  renderBatchQueueUI(stayInCamera);
}

function removeQueuedImage(index, event) {
  if (event) event.stopPropagation();
  queuedImages.splice(index, 1);
  if (queuedImages.length === 0) {
    resetScanner();
    return;
  }
  if (selectedQueueIndex >= queuedImages.length) {
    selectedQueueIndex = queuedImages.length - 1;
  }
  renderBatchQueueUI(false);
}

function selectQueuedImage(index) {
  if (!queuedImages[index]) return;
  selectedQueueIndex = index;
  const item = queuedImages[index];
  currentImageDataUrl = item.dataUrl;

  const img = document.getElementById("previewImage");
  img.src = item.dataUrl;
  img.classList.remove("hidden");

  document.getElementById("emptyViewportState").classList.add("hidden");
  document.getElementById("clearImageBtn").classList.remove("hidden");

  const badge = document.getElementById("viewportQueueBadge");
  if (queuedImages.length > 1) {
    badge.textContent = `Photo ${index + 1} of ${queuedImages.length}`;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
  renderBatchThumbnails();
}

function renderBatchQueueUI(stayInCamera = false) {
  const count = queuedImages.length;
  const analyzeBtn = document.getElementById("analyzeSpecimenBtn");
  const analyzeLabel = document.getElementById("analyzeBtnLabel");

  analyzeBtn.disabled = count === 0;
  analyzeLabel.textContent =
    count > 1 ? `Identify & Valuate All (${count} Photos)` : "Identify & Valuate Specimen";

  const strip = document.getElementById("batchQueueStrip");
  if (count > 0) {
    strip.classList.remove("hidden");
    document.getElementById("queueCountLabel").textContent = count;
    document.getElementById("scannerStatusDot").className = "w-2.5 h-2.5 rounded-full bg-brass-400";
    document.getElementById("scannerStatusText").textContent =
      count > 1 ? `${count} Photos Queued` : "Specimen Loaded";
  } else {
    strip.classList.add("hidden");
  }

  renderBatchThumbnails();
  if (!stayInCamera && count > 0) {
    selectQueuedImage(selectedQueueIndex);
  }
}

function renderBatchThumbnails() {
  const container = document.getElementById("batchThumbnailsContainer");
  container.innerHTML = "";
  queuedImages.forEach((item, idx) => {
    const isSelected = idx === selectedQueueIndex;
    const wrap = document.createElement("div");
    wrap.onclick = () => selectQueuedImage(idx);
    wrap.className = `relative flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${
      isSelected ? "border-brass-400 scale-105" : "border-slate-700 opacity-75 hover:opacity-100"
    }`;
    wrap.innerHTML = `
      <img src="${item.dataUrl}" alt="Queued ${idx + 1}" class="w-full h-full object-cover" />
      <button onclick="removeQueuedImage(${idx}, event)" class="absolute top-0 right-0 bg-royal-950/90 text-rose-400 hover:text-rose-300 text-[10px] font-bold px-1 leading-tight" title="Remove">×</button>
    `;
    container.appendChild(wrap);
  });
}

function loadDemoPreset() {
  const key = document.getElementById("demoPresetSelect").value;
  if (!key || !DEMO_SPECIMENS[key]) {
    showToast("Please select a UK coin or note specimen from the dropdown first.", "info");
    return;
  }
  stopCamera(false);
  const canvas = document.getElementById("captureCanvas");
  canvas.width = 640;
  canvas.height = 640;
  const ctx = canvas.getContext("2d");
  DEMO_SPECIMENS[key].drawFn(ctx, 640, 640);

  const dataUrl = canvas.toDataURL("image/png");
  queuedImages = [{
    id: "demo-" + Date.now(),
    dataUrl,
    base64: dataUrl.split(",")[1],
    mimeType: "image/png",
    label: DEMO_SPECIMENS[key].label
  }];
  selectedQueueIndex = 0;
  renderBatchQueueUI(false);
  analyzeCurrentSpecimen(key);
}

function resetScanner() {
  stopCamera(false);
  queuedImages = [];
  selectedQueueIndex = 0;
  batchAnalysisResults = [];
  activeBatchResultIndex = 0;
  currentImageDataUrl = null;
  currentAnalysisResult = null;

  document.getElementById("previewImage").classList.add("hidden");
  document.getElementById("viewportQueueBadge").classList.add("hidden");
  document.getElementById("batchQueueStrip").classList.add("hidden");
  document.getElementById("batchSummaryPanel").classList.add("hidden");
  document.getElementById("emptyViewportState").classList.remove("hidden");
  document.getElementById("clearImageBtn").classList.add("hidden");
  document.getElementById("analyzeSpecimenBtn").disabled = true;
  document.getElementById("analyzeBtnLabel").textContent = "Identify & Valuate Specimen";
  document.getElementById("fileUploadInput").value = "";
  document.getElementById("demoPresetSelect").value = "";

  document.getElementById("scannerStatusDot").className = "w-2.5 h-2.5 rounded-full bg-emerald-400";
  document.getElementById("scannerStatusText").textContent = "Ready for Capture";
}
```[cite: 13]

4. Click **Commit changes... → Commit changes**.

Say **"next"** when that's saved and I'll send **`js/ai.js`**.
