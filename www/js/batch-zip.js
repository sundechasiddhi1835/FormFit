
(function () {
  "use strict";

  function crc32(bytes) {
    let crc = -1;
    for (let i = 0; i < bytes.length; i++) {
      crc ^= bytes[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
      }
    }
    return (crc ^ -1) >>> 0;
  }

  function makeZip(files) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    const now = new Date();
    const dosTime =
      (now.getHours() << 11) |
      (now.getMinutes() << 5) |
      Math.floor(now.getSeconds() / 2);
    const dosDate =
      ((now.getFullYear() - 1980) << 9) |
      ((now.getMonth() + 1) << 5) |
      now.getDate();

    files.forEach(function (file) {
      const name = encoder.encode(file.name);
      const data = new Uint8Array(file.data);
      const crc = crc32(data);
      const local = new Uint8Array(30 + name.length);
      const lv = new DataView(local.buffer);

      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, name.length, true);
      lv.setUint16(28, 0, true);
      local.set(name, 30);

      const central = new Uint8Array(46 + name.length);
      const cv = new DataView(central.buffer);

      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      central.set(name, 46);

      localParts.push(local, data);
      centralParts.push(central);
      offset += local.length + data.length;
    });

    const centralSize = centralParts.reduce(
      (sum, part) => sum + part.length, 0
    );

    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob(
      localParts.concat(centralParts, [end]),
      { type: "application/zip" }
    );
  }

  function setup() {
    const results = document.getElementById("batchResults");
    if (!results || results.dataset.zipReady) return;

    results.dataset.zipReady = "yes";

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Download All (.ZIP)";
    button.style.cssText =
      "display:none;margin:0 0 14px;padding:11px 18px;" +
      "border:0;border-radius:8px;background:#2563eb;" +
      "color:white;font-weight:600;cursor:pointer;";

    results.parentNode.insertBefore(button, results);

    function updateButton() {
      const links = results.querySelectorAll("a.batch-download");
      button.style.display = links.length ? "inline-block" : "none";
      button.textContent = "Download All " + links.length + " Image(s) (.ZIP)";
    }

    button.addEventListener("click", async function () {
      const links = Array.from(
        results.querySelectorAll("a.batch-download")
      );

      if (!links.length) return;

      button.disabled = true;
      button.textContent = "Preparing ZIP...";

      try {
        const files = [];

        for (let i = 0; i < links.length; i++) {
          const response = await fetch(links[i].href);
          if (!response.ok) {
            throw new Error("Could not read " + links[i].download);
          }

          files.push({
            name: links[i].download || ("image-" + (i + 1)),
            data: await response.arrayBuffer()
          });
        }

        const zipBlob = makeZip(files);
        const zipUrl = URL.createObjectURL(zipBlob);
        const downloadLink = document.createElement("a");

        downloadLink.href = zipUrl;
        downloadLink.download = "FormFit_Batch_Images.zip";
        document.body.appendChild(downloadLink);
        downloadLink.click();
        downloadLink.remove();

        setTimeout(function () {
          URL.revokeObjectURL(zipUrl);
        }, 60000);
      } catch (error) {
        alert("ZIP creation failed: " + error.message);
      } finally {
        button.disabled = false;
        updateButton();
      }
    });

    new MutationObserver(updateButton).observe(results, {
      childList: true,
      subtree: true
    });

    updateButton();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup);
  } else {
    setup();
  }
})();
