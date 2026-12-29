
(function () {
"use strict";

const main = document.querySelector(".main");
const nav = document.querySelector('.nav[data-page="batch"]');

if (!main || !nav) return;

const markup = `
<section class="page batch-page" id="batchPage" hidden>

  <div class="page-heading">
    <div>
      <div class="eyebrow">MULTI-FILE WORKSPACE</div>
      <h1>Batch Processing</h1>
      <p>Prepare multiple photographs and signatures using the same settings.</p>
    </div>
  </div>

  <div class="batch-layout">

    <section class="batch-main">

      <div class="batch-card">
        <div class="batch-card-heading">
          <div>
            <span class="batch-step">01</span>
            <h2>Select images</h2>
            <p>Choose multiple JPG, PNG or WebP images.</p>
          </div>
        </div>

        <div class="batch-drop" id="batchDrop">
          <div class="batch-upload-icon">↑</div>
          <h3>Drop multiple images here</h3>
          <p>Or browse your computer to select files.</p>
          <button type="button" class="primary-button" id="batchBrowse">
            Choose images
          </button>
          <small>JPG · PNG · WEBP</small>
        </div>

        <input type="file" id="batchInput"
          accept="image/jpeg,image/png,image/webp"
          multiple hidden>

        <div class="batch-file-heading">
          <strong>Selected files</strong>
          <span id="batchCount">0 files</span>
        </div>

        <div id="batchFileList" class="batch-file-list">
          <div class="batch-empty">No images selected yet.</div>
        </div>

        <button type="button" class="batch-clear" id="batchClear">
          Clear selected files
        </button>
      </div>

      <div class="batch-card">
        <div class="batch-card-heading">
          <div>
            <span class="batch-step">02</span>
            <h2>Processing settings</h2>
            <p>These settings will be applied to every selected image.</p>
          </div>
        </div>

        <div class="batch-settings-grid">

          <label>Maximum width (px)
            <input id="batchWidth" type="number"
              min="1" max="12000" value="800">
          </label>

          <label>Maximum height (px)
            <input id="batchHeight" type="number"
              min="1" max="12000" value="800">
          </label>

          <label>Output format
            <select id="batchFormat">
              <option value="image/jpeg">JPG</option>
              <option value="image/png">PNG</option>
              <option value="image/webp">WebP</option>
            </select>
          </label>

          <label>Maximum file size (KB)
            <input id="batchMaxSize" type="number"
              min="1" placeholder="Optional">
          </label>

        </div>

        <label class="batch-check">
          <input type="checkbox" id="batchAspect" checked>
          Maintain aspect ratio (fit within maximum dimensions)
        </label>

        <div class="batch-quality-heading">
          <label for="batchQuality">Image quality</label>
          <strong id="batchQualityValue">85%</strong>
        </div>

        <input type="range" id="batchQuality"
          min="10" max="100" value="85">

        <p class="batch-note">
          PNG output does not support adjustable quality compression.
          Maximum file size is a target, not a guarantee.
        </p>

        <button type="button" class="primary-button batch-process-button"
          id="batchProcess" disabled>
          Process all images
        </button>

        <p id="batchMessage" class="batch-message" role="status">
          Select images to begin.
        </p>
      </div>

      <div class="batch-card">
        <div class="batch-card-heading">
          <div>
            <span class="batch-step">03</span>
            <h2>Processing results</h2>
            <p>Review and export each processed image.</p>
          </div>
        </div>

        <div id="batchResults" class="batch-results">
          <div class="batch-empty">Processed images will appear here.</div>
        </div>
      </div>

    </section>

    <aside class="batch-summary">
      <div class="batch-summary-card">
        <div class="section-heading">BATCH SUMMARY</div>

        <div class="batch-stat">
          <span>Selected</span>
          <strong id="batchSelectedStat">0</strong>
        </div>

        <div class="batch-stat">
          <span>Processed</span>
          <strong id="batchProcessedStat">0</strong>
        </div>

        <div class="batch-stat">
          <span>Successful</span>
          <strong id="batchSuccessStat">0</strong>
        </div>

        <div class="batch-stat">
          <span>Failed</span>
          <strong id="batchFailedStat">0</strong>
        </div>

        <div class="batch-summary-note">
          <span class="privacy-dot"></span>
          Files are processed locally on this device.
        </div>
      </div>
    </aside>

  </div>
</section>
`;

main.insertAdjacentHTML("beforeend", markup);

const $ = id => document.getElementById(id);

const input = $("batchInput");
const fileList = $("batchFileList");
const results = $("batchResults");

let files = [];
let outputURLs = [];

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  return (bytes / 1024).toFixed(1) + " KB";
}

function clearOutputURLs() {
  outputURLs.forEach(url => URL.revokeObjectURL(url));
  outputURLs = [];
}

function updateSummary(processed, successful, failed) {
  $("batchSelectedStat").textContent = files.length;
  $("batchProcessedStat").textContent = processed;
  $("batchSuccessStat").textContent = successful;
  $("batchFailedStat").textContent = failed;
  $("batchCount").textContent =
    files.length + (files.length === 1 ? " file" : " files");
}

function renderFiles() {
  fileList.replaceChildren();

  if (!files.length) {
    fileList.innerHTML =
      '<div class="batch-empty">No images selected yet.</div>';
  }

  files.forEach((file, index) => {
    const item = document.createElement("div");
    item.className = "batch-file-item";

    const info = document.createElement("div");
    info.className = "batch-file-info";

    const name = document.createElement("strong");
    name.textContent = file.name;

    const size = document.createElement("small");
    size.textContent = formatBytes(file.size);

    info.append(name, size);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "batch-remove";
    remove.textContent = "×";
    remove.title = "Remove file";
    remove.addEventListener("click", () => {
      files.splice(index, 1);
      clearOutputURLs();
      results.innerHTML =
        '<div class="batch-empty">Process your images to see results.</div>';
      updateSummary(0, 0, 0);
      renderFiles();
      $("batchProcess").disabled = files.length === 0;
      $("batchMessage").textContent = "File removed.";
    });

    item.append(info, remove);
    fileList.appendChild(item);
  });

  updateSummary(0, 0, 0);
}

function addFiles(selected) {
  const validTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  let rejected = 0;

  Array.from(selected).forEach(file => {
    if (!validTypes.includes(file.type)) {
      rejected++;
      return;
    }

    const duplicate = files.some(existing =>
      existing.name === file.name &&
      existing.size === file.size &&
      existing.lastModified === file.lastModified
    );

    if (!duplicate) files.push(file);
  });

  clearOutputURLs();

  results.innerHTML =
    '<div class="batch-empty">Process your images to see results.</div>';

  renderFiles();

  $("batchProcess").disabled = files.length === 0;

  $("batchMessage").textContent = rejected
    ? rejected + " unsupported file(s) skipped. " +
      files.length + " image(s) ready."
    : files.length + " image(s) ready for processing.";
}

$("batchBrowse").addEventListener("click", () => input.click());

input.addEventListener("change", () => {
  addFiles(input.files);
  input.value = "";
});

$("batchDrop").addEventListener("dragover", event => {
  event.preventDefault();
  $("batchDrop").classList.add("dragging");
});

$("batchDrop").addEventListener("dragleave", () => {
  $("batchDrop").classList.remove("dragging");
});

$("batchDrop").addEventListener("drop", event => {
  event.preventDefault();
  $("batchDrop").classList.remove("dragging");
  addFiles(event.dataTransfer.files);
});

$("batchQuality").addEventListener("input", () => {
  $("batchQualityValue").textContent =
    $("batchQuality").value + "%";
});

$("batchClear").addEventListener("click", () => {
  files = [];
  clearOutputURLs();
  results.innerHTML =
    '<div class="batch-empty">Processed images will appear here.</div>';
  renderFiles();
  $("batchProcess").disabled = true;
  $("batchMessage").textContent = "Selection cleared.";
});

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image."));
    };

    image.src = url;
  });
}

function canvasBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error("Image export failed."));
    }, type, quality);
  });
}

async function processOne(file, settings) {
  const image = await loadImage(file);

  let width = settings.width;
  let height = settings.height;

  if (settings.aspect) {
    const scale = Math.min(
      width / image.naturalWidth,
      height / image.naturalHeight,
      1
    );

    width = Math.max(1, Math.round(image.naturalWidth * scale));
    height = Math.max(1, Math.round(image.naturalHeight * scale));
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) throw new Error("Canvas is unavailable.");

  if (settings.format === "image/jpeg") {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
  }

  context.drawImage(image, 0, 0, width, height);

  let quality = settings.quality / 100;
  let blob = await canvasBlob(canvas, settings.format, quality);

  if (blob.type !== settings.format) {
    throw new Error("This output format is not supported by your browser.");
  }

  if (settings.maxSize > 0) {
    const limit = settings.maxSize * 1024;

    if (settings.format !== "image/png") {
      while (blob.size > limit && quality > 0.1) {
        quality = Math.max(0.1, quality - 0.05);
        blob = await canvasBlob(canvas, settings.format, quality);
      }
    }
  }

  const extension = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp"
  }[settings.format];

  const baseName = file.name.replace(/\.[^.]+$/, "");

  return {
    blob,
    name: baseName + "_formfit" + extension,
    width,
    height,
    originalSize: file.size,
    finalSize: blob.size,
    limitReached: settings.maxSize > 0 &&
      blob.size > settings.maxSize * 1024
  };
}

function showResult(result, originalName) {
  const item = document.createElement("div");
  item.className = "batch-result-item";

  const details = document.createElement("div");
  details.className = "batch-result-info";

  const name = document.createElement("strong");
  name.textContent = result.name;

  const dimensions = document.createElement("small");
  dimensions.textContent =
    result.width + " × " + result.height + " px";

  const size = document.createElement("small");
  size.textContent =
    formatBytes(result.originalSize) + " → " +
    formatBytes(result.finalSize);

  details.append(name, dimensions, size);

  const warning = document.createElement("div");
  warning.className = result.limitReached
    ? "batch-warning"
    : "batch-success";

  warning.textContent = result.limitReached
    ? "Maximum size target not reached"
    : "Processed successfully";

  const url = URL.createObjectURL(result.blob);
  outputURLs.push(url);

  const download = document.createElement("a");
  download.className = "batch-download";
  download.href = url;
  download.download = result.name;
  download.textContent = "↓ Download";

  item.append(details, warning, download);
  results.appendChild(item);
}

function showFailure(file, error) {
  const item = document.createElement("div");
  item.className = "batch-result-item";

  const name = document.createElement("strong");
  name.textContent = file.name;

  const message = document.createElement("div");
  message.className = "batch-warning";
  message.textContent = "Failed: " + error.message;

  item.append(name, message);
  results.appendChild(item);
}

$("batchProcess").addEventListener("click", async () => {
  if (!files.length) return;

  const width = Number($("batchWidth").value);
  const height = Number($("batchHeight").value);
  const maxSize = Number($("batchMaxSize").value || 0);

  if (!Number.isInteger(width) || width < 1 || width > 12000 ||
      !Number.isInteger(height) || height < 1 || height > 12000) {
    $("batchMessage").textContent =
      "Enter valid width and height values between 1 and 12000.";
    return;
  }

  if (maxSize < 0 || (maxSize && !Number.isFinite(maxSize))) {
    $("batchMessage").textContent =
      "Enter a valid maximum file size.";
    return;
  }

  const settings = {
    width,
    height,
    maxSize,
    format: $("batchFormat").value,
    quality: Number($("batchQuality").value),
    aspect: $("batchAspect").checked
  };

  clearOutputURLs();
  results.replaceChildren();

  $("batchProcess").disabled = true;
  $("batchBrowse").disabled = true;
  $("batchClear").disabled = true;

  let successful = 0;
  let failed = 0;
  let processed = 0;

  for (const file of files) {
    $("batchMessage").textContent =
      "Processing " + (processed + 1) + " of " + files.length +
      ": " + file.name;

    try {
      const result = await processOne(file, settings);
      showResult(result, file.name);
      successful++;
    } catch (error) {
      showFailure(file, error);
      failed++;
    }

    processed++;
    updateSummary(processed, successful, failed);
  }

  $("batchMessage").textContent =
    "Finished: " + successful + " successful, " +
    failed + " failed.";

  $("batchProcess").disabled = files.length === 0;
  $("batchBrowse").disabled = false;
  $("batchClear").disabled = false;
});

nav.addEventListener("click", () => {
  $("imagePage").hidden = true;
  $("otherPage").hidden = true;
  $("pdfPage").hidden = true;
  $("requirementsPage").hidden = true;
  $("batchPage").hidden = false;
  $("crumb").textContent = "Batch Processing";
});

})();
