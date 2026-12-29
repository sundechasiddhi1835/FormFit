
(function () {
"use strict";

const main = document.querySelector(".main");
const pdfNav = document.querySelector('.nav[data-page="pdf"]');
if (!main || !pdfNav) return;

pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";

const markup = `
<section class="page" id="pdfPage" hidden>
 <div class="page-heading">
  <div>
   <div class="eyebrow">DOCUMENT WORKSPACE</div>
   <h1>PDF Studio</h1>
   <p>Organise, edit, compress and export PDF documents on this device.</p>
  </div>
  <button class="subtle-button" id="pdfReset">Close document</button>
 </div>

 <div class="pdf-workspace">
  <aside class="pdf-pages">
   <div class="pdf-pages-head">
    <strong>Pages</strong>
    <small id="pdfPageCount">No document opened</small>
   </div>
   <div class="pdf-page-list" id="pdfPageList">
    <div class="pdf-empty-note">Open a PDF to see its pages.</div>
   </div>
  </aside>

  <section class="pdf-editor">
   <div class="pdf-editor-head">
    <strong id="pdfFileName">Document preview</strong>
    <small id="pdfPageLabel">No page selected</small>
   </div>

   <div class="pdf-toolbar">
    <button class="pdf-tool" id="pdfPrev">← Previous</button>
    <button class="pdf-tool" id="pdfNext">Next →</button>
    <button class="pdf-tool" id="pdfRotate">↻ Rotate</button>
    <button class="pdf-tool danger" id="pdfDelete">Delete page</button>
    <button class="pdf-tool" id="pdfUp">Move up ↑</button>
    <button class="pdf-tool" id="pdfDown">Move down ↓</button>
   </div>

   <div class="pdf-preview" id="pdfPreview">
    <div class="pdf-preview-empty">Open a PDF document to begin editing.</div>
   </div>

   <div class="pdf-bottom">
    <span id="pdfInfo">PDF files are processed locally.</span>
    <button class="pdf-open-button" id="pdfExport" disabled>
     ↓ Export edited PDF
    </button>
   </div>

   <div class="pdf-status" id="pdfStatus">
    Ready. Select one or more PDF files to begin.
   </div>

   <section id="pdfCompression"
    style="margin-top:24px;padding:20px;border:1px solid #dce2e9;border-radius:12px;background:#fff;">

    <div class="eyebrow">PDF OPTIMIZATION</div>
    <h2 style="margin:8px 0;">Compress PDF</h2>
    <p style="color:#748092;font-size:13px;">
     Reduce PDF file size while keeping the smallest valid result.
    </p>

    <div style="margin:18px 0;">
     <div style="display:flex;justify-content:space-between;gap:10px;">
      <label for="pdfCompressQuality">Image quality</label>
      <strong id="pdfCompressQualityValue">70%</strong>
     </div>
     <input id="pdfCompressQuality" type="range"
      min="30" max="90" value="70" style="width:100%;">
     <small style="color:#748092;">
      Lower quality generally creates smaller files.
     </small>
    </div>

    <button id="pdfCompressButton" class="pdf-open-button" disabled>
     Compress PDF
    </button>

    <div id="pdfCompressResults"
     style="display:none;margin-top:18px;padding:15px;background:#f4f7fa;border-radius:9px;">

     <h3 style="margin:0 0 12px;">Compression results</h3>

     <p>Current PDF size:
      <strong id="pdfOriginalSize">—</strong>
     </p>

     <p>Optimized PDF size:
      <strong id="pdfCompressedSize">—</strong>
     </p>

     <p>Size reduction:
      <strong id="pdfReduction">—</strong>
     </p>

     <p id="pdfCompressionMessage"
      style="font-size:13px;color:#64748b;"></p>

     <button id="pdfDownloadCompressed"
      class="pdf-open-button" style="margin-top:10px;" disabled>
      ↓ Download smaller PDF
     </button>
    </div>

    <p style="font-size:12px;color:#9a6c35;margin-top:14px;">
     Note: Image-based compression converts pages into images.
     Selectable text, hyperlinks and interactive PDF features are
     not preserved in that compressed copy. Your original document
     remains available.
    </p>
   </section>

  </section>
 </div>

 <input type="file" id="pdfInput"
  accept="application/pdf,.pdf" multiple hidden>
</section>`;

main.insertAdjacentHTML("beforeend", markup);

const $ = id => document.getElementById(id);

let doc = null;
let current = 0;
let fileName = "document";
let busy = false;
let originalSize = 0;
let compressedBlob = null;
let compressedUrl = null;

function status(message, error = false) {
 $("pdfStatus").textContent = message;
 $("pdfStatus").style.color = error ? "#b64d4d" : "#64806f";
}

function count() {
 return doc ? doc.getPageCount() : 0;
}

function formatSize(bytes) {
 if (bytes < 1024) return bytes + " bytes";
 if (bytes < 1024 * 1024)
  return (bytes / 1024).toFixed(1) + " KB";
 return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function clearCompressionResult() {
 compressedBlob = null;
 $("pdfCompressResults").style.display = "none";
 $("pdfDownloadCompressed").disabled = true;
}

function updateControls() {
 const total = count();

 $("pdfPageCount").textContent = total
  ? total + " page" + (total === 1 ? "" : "s")
  : "No document opened";

 $("pdfPageLabel").textContent = total
  ? "Page " + (current + 1) + " of " + total
  : "No page selected";

 $("pdfPrev").disabled = !doc || current === 0 || busy;
 $("pdfNext").disabled = !doc || current >= total - 1 || busy;
 $("pdfRotate").disabled = !doc || busy;
 $("pdfDelete").disabled = !doc || busy;
 $("pdfUp").disabled = !doc || current === 0 || busy;
 $("pdfDown").disabled = !doc || current >= total - 1 || busy;
 $("pdfExport").disabled = !doc || busy;
 $("pdfCompressButton").disabled = !doc || busy;
}

async function renderDocument() {
 if (!doc) return;

 busy = true;
 updateControls();

 try {
  const bytes = await doc.save();

  const pdf = await pdfjsLib.getDocument({
   data: bytes.slice()
  }).promise;

  const page = await pdf.getPage(current + 1);
  const viewport = page.getViewport({ scale: 1.15 });
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);

  $("pdfPreview").replaceChildren(canvas);

  await page.render({
   canvasContext: context,
   viewport: viewport
  }).promise;

  $("pdfInfo").textContent =
   canvas.width + " × " + canvas.height + " px";

  $("pdfPageLabel").textContent =
   "Page " + (current + 1) + " of " + count();

  $("pdfFileName").textContent = fileName;

  await renderThumbnails(pdf);
  status("Page preview updated.");

 } catch (error) {
  status("Could not render this PDF page: " + error.message, true);
 } finally {
  busy = false;
  updateControls();
 }
}

async function renderThumbnails(pdf) {
 const list = $("pdfPageList");
 list.replaceChildren();

 for (let i = 0; i < count(); i++) {
  const item = document.createElement("button");
  item.className =
   "pdf-page-item" + (i === current ? " selected" : "");

  const label = document.createElement("span");
  label.textContent = "Page " + (i + 1);
  item.appendChild(label);

  item.addEventListener("click", () => {
   current = i;
   renderDocument();
  });

  list.appendChild(item);

  try {
   const page = await pdf.getPage(i + 1);
   const viewport = page.getViewport({ scale: 0.22 });
   const thumb = document.createElement("canvas");

   thumb.width = Math.max(1, Math.floor(viewport.width));
   thumb.height = Math.max(1, Math.floor(viewport.height));

   await page.render({
    canvasContext: thumb.getContext("2d"),
    viewport: viewport
   }).promise;

   item.insertBefore(thumb, label);
  } catch (error) {}
 }
}

async function openFiles(files) {
 const selectedFiles = Array.from(files || []);

 if (!selectedFiles.length) return;

 if (selectedFiles.some(f =>
  f.type !== "application/pdf" &&
  !f.name.toLowerCase().endsWith(".pdf")
 )) {
  status("Please select PDF files only.", true);
  return;
 }

 busy = true;
 updateControls();
 status("Opening PDF document(s)...");

 try {
  if (selectedFiles.length === 1) {
   const selectedFile = selectedFiles[0];
   const bytes = await selectedFile.arrayBuffer();

   doc = await PDFLib.PDFDocument.load(bytes);
   fileName = selectedFile.name;
   originalSize = bytes.byteLength;

  } else {
   const merged = await PDFLib.PDFDocument.create();

   for (const file of selectedFiles) {
    const bytes = await file.arrayBuffer();
    const source = await PDFLib.PDFDocument.load(bytes);
    const copied = await merged.copyPages(
     source, source.getPageIndices()
    );
    copied.forEach(page => merged.addPage(page));
   }

   doc = merged;
   fileName = "Merged document.pdf";
   originalSize = (await doc.save()).byteLength;
  }

  current = 0;
  clearCompressionResult();

  await renderDocument();

  status(selectedFiles.length > 1
   ? "PDFs merged successfully. You can now edit the combined document."
   : "PDF opened successfully. Select pages to edit.");

 } catch (error) {
  doc = null;
  status("Could not open PDF: " + error.message, true);

 } finally {
  busy = false;
  updateControls();
 }
}

async function mutate(action) {
 if (!doc || busy) return;

 busy = true;
 updateControls();

 try {
  await action();
  clearCompressionResult();
  await renderDocument();

 } catch (error) {
  status("PDF operation failed: " + error.message, true);

 } finally {
  busy = false;
  updateControls();
 }
}

function canvasToJpeg(canvas, quality) {
 return new Promise((resolve, reject) => {
  canvas.toBlob(blob => {
   if (blob) resolve(blob);
   else reject(new Error("Could not create a page image."));
  }, "image/jpeg", quality);
 });
}

/* SMART PDF COMPRESSION */

async function compressPdf() {
 if (!doc || busy) return;

 busy = true;
 clearCompressionResult();
 updateControls();

 try {
  status("Checking current PDF size...");

  /* Save the current document, including any page edits. */
  const sourceBytes = await doc.save({
   useObjectStreams: true
  });

  const comparisonSize = sourceBytes.byteLength;

  $("pdfOriginalSize").textContent =
   formatSize(comparisonSize);

  status("Trying optimized PDF output...");

  /*
   * PDF-Lib has already serialized the document.
   * Now compare image-based compression against this
   * valid PDF instead of assuming compression will help.
   */

  const sourcePdf = await pdfjsLib.getDocument({
   data: sourceBytes.slice()
  }).promise;

  const quality =
   Number($("pdfCompressQuality").value) / 100;

  const outputPdf = await PDFLib.PDFDocument.create();
  const total = sourcePdf.numPages;

  for (let i = 1; i <= total; i++) {
   status("Testing compression: page " + i + " of " + total + "...");

   const page = await sourcePdf.getPage(i);
   const originalViewport = page.getViewport({ scale: 1 });
   const renderScale = 1.35;
   const viewport = page.getViewport({ scale: renderScale });

   const canvas = document.createElement("canvas");
   const context = canvas.getContext("2d");

   canvas.width = Math.ceil(viewport.width);
   canvas.height = Math.ceil(viewport.height);

   context.fillStyle = "#ffffff";
   context.fillRect(0, 0, canvas.width, canvas.height);

   await page.render({
    canvasContext: context,
    viewport: viewport
   }).promise;

   const imageBlob = await canvasToJpeg(canvas, quality);
   const imageBytes = await imageBlob.arrayBuffer();
   const embeddedImage = await outputPdf.embedJpg(imageBytes);

   const outputPage = outputPdf.addPage([
    originalViewport.width,
    originalViewport.height
   ]);

   outputPage.drawImage(embeddedImage, {
    x: 0,
    y: 0,
    width: originalViewport.width,
    height: originalViewport.height
   });

   canvas.width = 1;
   canvas.height = 1;
  }

  status("Comparing PDF file sizes...");

  const outputBytes = await outputPdf.save();
  const optimizedSize = outputBytes.byteLength;

  $("pdfCompressedSize").textContent =
   formatSize(optimizedSize);

  const reduction =
   ((comparisonSize - optimizedSize) / comparisonSize) * 100;

  if (optimizedSize < comparisonSize) {
   compressedBlob = new Blob(
    [outputBytes],
    { type: "application/pdf" }
   );

   $("pdfReduction").textContent =
    reduction.toFixed(1) + "% smaller";

   $("pdfCompressionMessage").textContent =
    "Success! The optimized PDF is smaller than the current PDF. You can download it below.";

   $("pdfCompressionMessage").style.color = "#28794b";
   $("pdfDownloadCompressed").disabled = false;

   status("Compression successful. A smaller PDF is ready to download.");

  } else {
   compressedBlob = null;

   $("pdfReduction").textContent =
    "No size reduction";

   $("pdfCompressionMessage").textContent =
    "This PDF is already smaller than the image-based version. No larger download will be offered. Your original PDF remains unchanged.";

   $("pdfCompressionMessage").style.color = "#9a6c35";
   $("pdfDownloadCompressed").disabled = true;

   status("No smaller version was found. Your original PDF is unchanged.");
  }

  $("pdfCompressResults").style.display = "block";

 } catch (error) {
  compressedBlob = null;
  $("pdfDownloadCompressed").disabled = true;
  status("Compression failed: " + error.message, true);

 } finally {
  busy = false;
  updateControls();
 }
}

/* FILE SELECTION FIX */

$("pdfInput").addEventListener("change", e => {
 const selectedFiles = Array.from(e.target.files || []);
 e.target.value = "";
 openFiles(selectedFiles);
});

$("pdfPrev").addEventListener("click", () => {
 if (current > 0 && !busy) {
  current--;
  renderDocument();
 }
});

$("pdfNext").addEventListener("click", () => {
 if (current < count() - 1 && !busy) {
  current++;
  renderDocument();
 }
});

$("pdfRotate").addEventListener("click", () =>
 mutate(() => {
  const page = doc.getPage(current);
  const angle = page.getRotation().angle;
  page.setRotation(PDFLib.degrees((angle + 90) % 360));
 })
);

$("pdfDelete").addEventListener("click", () => {
 if (count() <= 1) {
  status("A PDF must contain at least one page. This last page cannot be deleted.", true);
  return;
 }

 mutate(() => {
  doc.removePage(current);
  current = Math.min(current, count() - 1);
 });
});

$("pdfUp").addEventListener("click", () =>
 mutate(() => {
  if (current > 0) {
   const pages = doc.getPages();
   const copied = pages[current];
   doc.removePage(current);
   doc.insertPage(current - 1, copied);
   current--;
  }
 })
);

$("pdfDown").addEventListener("click", () =>
 mutate(() => {
  if (current < count() - 1) {
   const pages = doc.getPages();
   const copied = pages[current];
   doc.removePage(current);
   doc.insertPage(current + 1, copied);
   current++;
  }
 })
);

$("pdfExport").addEventListener("click", async () => {
 if (!doc || busy) return;

 try {
  const bytes = await doc.save();
  const blob = new Blob([bytes], {
   type: "application/pdf"
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download =
   fileName.replace(/\.pdf$/i, "") +
   (fileName.toLowerCase().includes("merged") ? "" : "-edited") +
   ".pdf";

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 2000);
  status("Edited PDF exported successfully.");

 } catch (error) {
  status("Export failed: " + error.message, true);
 }
});

$("pdfCompressQuality").addEventListener("input", e => {
 $("pdfCompressQualityValue").textContent =
  e.target.value + "%";
});

$("pdfCompressButton").addEventListener("click", compressPdf);

$("pdfDownloadCompressed").addEventListener("click", () => {
 if (!compressedBlob) return;

 if (compressedUrl) URL.revokeObjectURL(compressedUrl);

 compressedUrl = URL.createObjectURL(compressedBlob);

 const a = document.createElement("a");
 a.href = compressedUrl;
 a.download =
  fileName.replace(/\.pdf$/i, "") + "-compressed.pdf";

 document.body.appendChild(a);
 a.click();
 a.remove();

 status("Smaller compressed PDF downloaded successfully.");
});

$("pdfReset").addEventListener("click", () => {
 doc = null;
 current = 0;
 fileName = "document";
 originalSize = 0;
 clearCompressionResult();

 if (compressedUrl) {
  URL.revokeObjectURL(compressedUrl);
  compressedUrl = null;
 }

 $("pdfPageList").innerHTML =
  '<div class="pdf-empty-note">Open a PDF to see its pages.</div>';

 $("pdfPreview").innerHTML =
  '<div class="pdf-preview-empty">Open a PDF document to begin editing.</div>';

 $("pdfFileName").textContent = "Document preview";
 $("pdfInfo").textContent = "PDF files are processed locally.";

 status("Document closed. You can open another PDF.");
 updateControls();
});

pdfNav.addEventListener("click", () => {
 $("imagePage").hidden = true;
 $("otherPage").hidden = true;
 $("pdfPage").hidden = false;
 $("crumb").textContent = "PDF Studio";
});

$("openTop").addEventListener("click", () => {
 if (!$("pdfPage").hidden) $("pdfInput").click();
});

$("pdfPage").hidden = true;
updateControls();

})();
