
(function () {
"use strict";

const main = document.querySelector(".main");
const nav = document.querySelector('.nav[data-page="requirements"]');
if (!main || !nav) return;

const markup = `
<section class="page requirements-page" id="requirementsPage" hidden>
 <div class="page-heading">
  <div>
   <div class="eyebrow">APPLICATION PREPARATION</div>
   <h1>Form Requirements</h1>
   <p>Define application rules and check whether your files meet them.</p>
  </div>
 </div>

 <div class="req-layout">
  <section class="req-main">
   <div class="req-card">
    <div class="req-card-heading">
     <div><strong>Requirement profile</strong><small>Create rules for an exam, job or online application.</small></div>
     <span class="req-step">01</span>
    </div>
    <label>Profile name
     <input id="reqName" type="text" placeholder="Example: College Admission 2027">
    </label>
    <div class="req-grid">
     <label>Document type
      <select id="reqType">
       <option value="photo">Photograph</option>
       <option value="signature">Signature</option>
       <option value="pdf">PDF document</option>
      </select>
     </label>
     <label>Accepted format
      <select id="reqFormat">
       <option value="image/jpeg">JPG</option>
       <option value="image/png">PNG</option>
       <option value="image/webp">WebP</option>
       <option value="application/pdf">PDF</option>
      </select>
     </label>
    </div>
    <div class="req-grid" id="reqDimensions">
     <label>Width (pixels)
      <input id="reqWidth" type="number" min="1" placeholder="Example: 300">
     </label>
     <label>Height (pixels)
      <input id="reqHeight" type="number" min="1" placeholder="Example: 400">
     </label>
    </div>
    <div class="req-grid" id="reqPdfSize" hidden>
     <label>PDF page size
      <select id="reqPageSize">
       <option value="any">Any size</option>
       <option value="A4">A4</option>
       <option value="A3">A3</option>
       <option value="Letter">Letter</option>
       <option value="Legal">Legal</option>
      </select>
     </label>
     <label>Maximum pages
      <input id="reqPages" type="number" min="1" placeholder="Optional">
     </label>
    </div>
    <div class="req-grid">
     <label>Maximum file size (KB)
      <input id="reqMaxSize" type="number" min="1" placeholder="Example: 100">
     </label>
     <label>Minimum file size (KB)
      <input id="reqMinSize" type="number" min="0" placeholder="Optional">
     </label>
    </div>
    <div class="req-actions">
     <button class="req-primary" id="reqSave">Save requirement profile</button>
     <button class="req-secondary" id="reqClear">Clear fields</button>
    </div>
    <p class="req-message" id="reqFormMessage" role="status">Enter the application requirements to create a profile.</p>
   </div>

   <div class="req-card">
    <div class="req-card-heading">
     <div><strong>Check a file</strong><small>Compare a photograph, signature or PDF against a profile.</small></div>
     <span class="req-step">02</span>
    </div>
    <label>Select saved profile
     <select id="reqProfileSelect">
      <option value="">Choose a requirement profile</option>
     </select>
    </label>
    <div class="req-upload" id="reqDrop">
     <div class="req-upload-symbol">↑</div>
     <strong>Select a file to inspect</strong>
     <small>Your file is checked locally on this device.</small>
     <button type="button" class="req-secondary" id="reqBrowse">Browse files</button>
     <input type="file" id="reqFile" hidden>
    </div>
    <div class="req-result" id="reqResult" hidden>
     <div class="req-result-head">
      <strong id="reqResultTitle">Check results</strong>
      <span id="reqResultStatus"></span>
     </div>
     <div id="reqResultDetails"></div>
    </div>
    <p class="req-message" id="reqCheckMessage" role="status">Choose a profile and file to begin checking.</p>
   </div>
  </section>

  <aside class="req-side">
   <div class="req-card">
    <div class="req-card-heading">
     <div><strong>Saved profiles</strong><small>Your locally saved requirements.</small></div>
    </div>
    <div id="reqSavedList" class="req-saved-list">
     <div class="req-empty">No profiles saved yet.</div>
    </div>
    <button class="req-secondary req-wide" id="reqDeleteAll">Delete all profiles</button>
   </div>
   <div class="req-card req-help">
    <strong>How checking works</strong>
    <p>FormFit checks file type, dimensions, file size and PDF page count or page size where applicable.</p>
    <p>A check does not guarantee acceptance by an application website. Always compare with its official instructions.</p>
   </div>
  </aside>
 </div>
</section>`;

main.insertAdjacentHTML("beforeend", markup);

const $ = id => document.getElementById(id);
const storageKey = "formfit_requirement_profiles_v1";
let profiles = loadProfiles();

function loadProfiles() {
 try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
  return Array.isArray(saved) ? saved : [];
 } catch (e) {
  return [];
 }
}

function saveProfiles() {
 localStorage.setItem(storageKey, JSON.stringify(profiles));
 renderProfiles();
}

function message(id, text, error) {
 $(id).textContent = text;
 $(id).classList.toggle("error", !!error);
}

function updateTypeFields() {
 const pdf = $("reqType").value === "pdf";
 $("reqDimensions").hidden = pdf;
 $("reqPdfSize").hidden = !pdf;

 if (pdf) {
  $("reqFormat").value = "application/pdf";
  $("reqFormat").disabled = true;
 } else {
  $("reqFormat").disabled = false;
  if ($("reqFormat").value === "application/pdf") {
   $("reqFormat").value = "image/jpeg";
  }
 }
}

$("reqType").addEventListener("change", updateTypeFields);

function clearFields() {
 $("reqName").value = "";
 $("reqType").value = "photo";
 $("reqFormat").value = "image/jpeg";
 $("reqWidth").value = "";
 $("reqHeight").value = "";
 $("reqMaxSize").value = "";
 $("reqMinSize").value = "";
 $("reqPages").value = "";
 $("reqPageSize").value = "any";
 updateTypeFields();
 message("reqFormMessage", "Fields cleared.", false);
}

$("reqClear").addEventListener("click", clearFields);

function renderProfiles() {
 const select = $("reqProfileSelect");
 const previous = select.value;
 select.replaceChildren();

 const first = document.createElement("option");
 first.value = "";
 first.textContent = "Choose a requirement profile";
 select.appendChild(first);

 profiles.forEach((profile, index) => {
  const option = document.createElement("option");
  option.value = String(index);
  option.textContent = profile.name + " — " + profile.type;
  select.appendChild(option);
 });

 if (previous && profiles[Number(previous)]) select.value = previous;

 const list = $("reqSavedList");
 list.replaceChildren();

 if (!profiles.length) {
  const empty = document.createElement("div");
  empty.className = "req-empty";
  empty.textContent = "No profiles saved yet.";
  list.appendChild(empty);
  return;
 }

 profiles.forEach((profile, index) => {
  const item = document.createElement("div");
  item.className = "req-saved-item";

  const info = document.createElement("div");
  const name = document.createElement("strong");
  name.textContent = profile.name;
  const detail = document.createElement("small");
  detail.textContent = profile.type + " · " + profile.formatLabel;
  info.append(name, detail);

  const actions = document.createElement("div");
  actions.className = "req-item-actions";

  const use = document.createElement("button");
  use.textContent = "Use";
  use.type = "button";
  use.addEventListener("click", () => {
   select.value = String(index);
   message("reqCheckMessage", "Profile selected. Now choose a file.", false);
  });

  const remove = document.createElement("button");
  remove.textContent = "×";
  remove.type = "button";
  remove.title = "Delete profile";
  remove.addEventListener("click", () => {
   profiles.splice(index, 1);
   saveProfiles();
  });

  actions.append(use, remove);
  item.append(info, actions);
  list.appendChild(item);
 });
}

function getFormProfile() {
 const type = $("reqType").value;
 const format = $("reqFormat").value;
 const name = $("reqName").value.trim();

 if (!name) throw new Error("Enter a profile name.");

 const maxSize = $("reqMaxSize").value === "" ? null : Number($("reqMaxSize").value);
 const minSize = $("reqMinSize").value === "" ? null : Number($("reqMinSize").value);

 if (maxSize !== null && (!Number.isFinite(maxSize) || maxSize <= 0)) {
  throw new Error("Maximum file size must be greater than zero.");
 }
 if (minSize !== null && (!Number.isFinite(minSize) || minSize < 0)) {
  throw new Error("Minimum file size cannot be negative.");
 }
 if (maxSize !== null && minSize !== null && minSize > maxSize) {
  throw new Error("Minimum file size cannot exceed maximum file size.");
 }

 const profile = {
  name,
  type,
  format,
  formatLabel: format === "image/jpeg" ? "JPG" :
   format === "image/png" ? "PNG" :
   format === "image/webp" ? "WebP" : "PDF",
  maxSize,
  minSize,
  width: null,
  height: null,
  pageSize: "any",
  pages: null
 };

 if (type !== "pdf") {
  const width = $("reqWidth").value === "" ? null : Number($("reqWidth").value);
  const height = $("reqHeight").value === "" ? null : Number($("reqHeight").value);

  if ((width === null) !== (height === null)) {
   throw new Error("Enter both width and height, or leave both blank.");
  }
  if (width !== null && (!Number.isInteger(width) || width < 1 ||
      !Number.isInteger(height) || height < 1)) {
   throw new Error("Image dimensions must be positive whole numbers.");
  }
  profile.width = width;
  profile.height = height;
 } else {
  profile.pageSize = $("reqPageSize").value;
  profile.pages = $("reqPages").value === "" ? null : Number($("reqPages").value);
  if (profile.pages !== null && (!Number.isInteger(profile.pages) || profile.pages < 1)) {
   throw new Error("Maximum pages must be a positive whole number.");
  }
 }

 return profile;
}

$("reqSave").addEventListener("click", () => {
 try {
  const profile = getFormProfile();
  profiles.push(profile);
  saveProfiles();
  $("reqProfileSelect").value = String(profiles.length - 1);
  message("reqFormMessage", "Requirement profile saved successfully.", false);
 } catch (error) {
  message("reqFormMessage", error.message, true);
 }
});

$("reqDeleteAll").addEventListener("click", () => {
 if (!profiles.length) {
  message("reqFormMessage", "There are no profiles to delete.", false);
  return;
 }
 if (!confirm("Delete all saved requirement profiles?")) return;
 profiles = [];
 saveProfiles();
 $("reqResult").hidden = true;
 message("reqFormMessage", "All profiles deleted.", false);
});

$("reqBrowse").addEventListener("click", () => $("reqFile").click());

$("reqDrop").addEventListener("dragover", event => {
 event.preventDefault();
 $("reqDrop").classList.add("dragging");
});
$("reqDrop").addEventListener("dragleave", () => {
 $("reqDrop").classList.remove("dragging");
});
$("reqDrop").addEventListener("drop", event => {
 event.preventDefault();
 $("reqDrop").classList.remove("dragging");
 const file = event.dataTransfer.files[0];
 if (file) checkFile(file);
});

$("reqFile").addEventListener("change", event => {
 const file = event.target.files[0];
 if (file) checkFile(file);
 event.target.value = "";
});

function addResult(label, value, passed, details) {
 const row = document.createElement("div");
 row.className = "req-check-row";

 const left = document.createElement("div");
 const title = document.createElement("strong");
 title.textContent = label;
 const sub = document.createElement("small");
 sub.textContent = details || "";
 left.append(title, sub);

 const status = document.createElement("span");
 status.className = passed ? "req-pass" : "req-fail";
 status.textContent = value;

 row.append(left, status);
 $("reqResultDetails").appendChild(row);
 return passed;
}

async function checkFile(file) {
 const selected = $("reqProfileSelect").value;
 if (selected === "" || !profiles[Number(selected)]) {
  message("reqCheckMessage", "Please select a saved requirement profile first.", true);
  return;
 }

 const profile = profiles[Number(selected)];
 $("reqResult").hidden = false;
 $("reqResultTitle").textContent = file.name;
 $("reqResultStatus").textContent = "CHECKING";
 $("reqResultDetails").replaceChildren();
 message("reqCheckMessage", "Checking your file locally...", false);

 const checks = [];
 const sizeKB = file.size / 1024;
 const expectedType = profile.format;
 const actualType = file.type ||
  (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "");

 checks.push(addResult(
  "File format",
  actualType === expectedType ? "PASS" : "FAIL",
  actualType === expectedType,
  "Required: " + profile.formatLabel + " · Detected: " + (actualType || "Unknown")
 ));

 if (profile.minSize !== null) {
  checks.push(addResult(
   "Minimum file size",
   sizeKB >= profile.minSize ? "PASS" : "FAIL",
   sizeKB >= profile.minSize,
   "Required: at least " + profile.minSize + " KB · Actual: " + sizeKB.toFixed(1) + " KB"
  ));
 }
 if (profile.maxSize !== null) {
  checks.push(addResult(
   "Maximum file size",
   sizeKB <= profile.maxSize ? "PASS" : "FAIL",
   sizeKB <= profile.maxSize,
   "Limit: " + profile.maxSize + " KB · Actual: " + sizeKB.toFixed(1) + " KB"
  ));
 }

 if (profile.type !== "pdf" && actualType === expectedType &&
     /^image\/(jpeg|png|webp)$/.test(actualType)) {
  try {
   const dimensions = await readImageDimensions(file);
   if (profile.width !== null && profile.height !== null) {
    const passed = dimensions.width === profile.width &&
                   dimensions.height === profile.height;
    checks.push(addResult(
     "Image dimensions",
     passed ? "PASS" : "FAIL",
     passed,
     "Required: " + profile.width + " × " + profile.height +
      " px · Actual: " + dimensions.width + " × " + dimensions.height + " px"
    ));
   } else {
    checks.push(addResult(
     "Image dimensions",
     "INFO",
     true,
     "Actual: " + dimensions.width + " × " + dimensions.height +
      " px · No exact dimensions specified"
    ));
   }
  } catch (error) {
   checks.push(addResult("Image readability", "FAIL", false, error.message));
  }
 }

 if (profile.type === "pdf" && actualType === "application/pdf") {
  if (typeof PDFLib === "undefined") {
   checks.push(addResult("PDF inspection", "UNAVAILABLE", false,
    "PDF library is not loaded."));
  } else {
   try {
    const bytes = await file.arrayBuffer();
    const pdf = await PDFLib.PDFDocument.load(bytes);
    const pageCount = pdf.getPageCount();

    if (profile.pages !== null) {
     const passed = pageCount <= profile.pages;
     checks.push(addResult(
      "PDF page count",
      passed ? "PASS" : "FAIL",
      passed,
      "Maximum: " + profile.pages + " · Actual: " + pageCount
     ));
    } else {
     checks.push(addResult(
      "PDF page count",
      "INFO",
      true,
      "Actual: " + pageCount + " page(s) · No maximum specified"
     ));
    }

    if (profile.pageSize !== "any") {
     const page = pdf.getPage(0);
     const size = page.getSize();
     const width = size.width;
     const height = size.height;
     const a4 = Math.abs(width - 595.28) < 5 && Math.abs(height - 841.89) < 5;
     const a3 = Math.abs(width - 841.89) < 5 && Math.abs(height - 1190.55) < 5;
     const letter = Math.abs(width - 612) < 5 && Math.abs(height - 792) < 5;
     const legal = Math.abs(width - 612) < 5 && Math.abs(height - 1008) < 5;
     const matches = {
      A4: a4, A3: a3, Letter: letter, Legal: legal
     }[profile.pageSize];

     checks.push(addResult(
      "PDF page size",
      matches ? "PASS" : "FAIL",
      matches,
      "Required: " + profile.pageSize + " · First page: " +
       Math.round(width) + " × " + Math.round(height) + " PDF points"
     ));
    } else {
     checks.push(addResult(
      "PDF page size",
      "INFO",
      true,
      "No specific page size required."
     ));
    }
   } catch (error) {
    checks.push(addResult("PDF readability", "FAIL", false,
     "Could not inspect PDF: " + error.message));
   }
  }
 }

 const failed = checks.filter(result => !result).length;
 const passed = checks.length - failed;

 $("reqResultStatus").textContent = failed === 0 ? "ALL CHECKS PASSED" : failed + " CHECK(S) FAILED";
 $("reqResultStatus").className = failed === 0 ? "req-pass" : "req-fail";

 message(
  "reqCheckMessage",
  passed + " check(s) passed; " + failed +
   " check(s) failed. Review each result above.",
  failed > 0
 );
}

function readImageDimensions(file) {
 return new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
   const result = {width: image.naturalWidth, height: image.naturalHeight};
   URL.revokeObjectURL(url);
   resolve(result);
  };
  image.onerror = () => {
   URL.revokeObjectURL(url);
   reject(new Error("The selected image could not be read."));
  };
  image.src = url;
 });
}

updateTypeFields();
renderProfiles();

nav.addEventListener("click", () => {
 $("imagePage").hidden = true;
 $("otherPage").hidden = true;
 $("pdfPage").hidden = true;
 $("requirementsPage").hidden = false;
 $("crumb").textContent = "Form Requirements";
});

})();
