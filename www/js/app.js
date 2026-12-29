const $ = id => document.getElementById(id);
let sourceImage = null;
let sourceFile = null;
let processedBlob = null;
let ratio = 1;
let rotation = 0;
let updatingDimensions = false;

const canvas = $("previewCanvas");
const ctx = canvas.getContext("2d");

function setMessage(text, error=false) {
  $("message").textContent = text;
  $("message").style.color = error ? "#b64d4d" : "#64806f";
}
function formatBytes(bytes) {
  return bytes < 1024 ? bytes + " B" : (bytes/1024).toFixed(1) + " KB";
}
function showOriginal() {
  if (!sourceImage) return;
  const w = sourceImage.naturalWidth, h = sourceImage.naturalHeight;
  const rotated = Math.abs(rotation % 180) === 90;
  canvas.width = rotated ? h : w;
  canvas.height = rotated ? w : h;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.save();
  ctx.translate(canvas.width/2,canvas.height/2);
  ctx.rotate(rotation*Math.PI/180);
  ctx.drawImage(sourceImage,-w/2,-h/2);
  ctx.restore();
}
function loadFile(file) {
  if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
    setMessage("Please choose a JPG, PNG or WebP image.",true);
    return;
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    if (sourceImage && sourceImage.src.startsWith("blob:")) URL.revokeObjectURL(sourceImage.src);
    sourceImage = img;
    sourceFile = file;
    rotation = 0;
    ratio = img.naturalWidth / img.naturalHeight;
    $("widthInput").value = img.naturalWidth;
    $("heightInput").value = img.naturalHeight;
    $("cropX").value = 0;
    $("cropY").value = 0;
    $("cropW").value = img.naturalWidth;
    $("cropH").value = img.naturalHeight;
    $("fileLabel").textContent = file.name;
    $("previewStatus").textContent = "SOURCE LOADED";
    $("dimensions").textContent = img.naturalWidth+" × "+img.naturalHeight+" px";
    $("fileSize").textContent = formatBytes(file.size);
    $("emptyState").hidden = true;
    canvas.hidden = false;
    $("processButton").disabled = false;
    $("downloadButton").disabled = true;
    processedBlob = null;
    showOriginal();
    setMessage("Image loaded. Adjust the settings and process your image.");
    URL.revokeObjectURL(url);
  };
  img.onerror = () => { URL.revokeObjectURL(url); setMessage("The selected image could not be opened.",true); };
  img.src = url;
}
function updateDimension(changed) {
  if (updatingDimensions || !$("aspect").checked) return;
  updatingDimensions = true;
  const value = Number($(changed).value);
  if (value > 0) {
    if (changed === "widthInput") $("heightInput").value = Math.max(1,Math.round(value/ratio));
    else $("widthInput").value = Math.max(1,Math.round(value*ratio));
  }
  updatingDimensions = false;
}
$("widthInput").addEventListener("input",()=>updateDimension("widthInput"));
$("heightInput").addEventListener("input",()=>updateDimension("heightInput"));
$("quality").addEventListener("input",()=>{$("qualityValue").textContent=$("quality").value+"%";});
function rotate(degrees) {
  if (!sourceImage) return;
  rotation = (rotation + degrees + 360) % 360;
  const oldW = Number($("cropW").value), oldH = Number($("cropH").value);
  const oldX = Number($("cropX").value), oldY = Number($("cropY").value);
  if (degrees % 180 !== 0) {
    $("cropW").value = oldH; $("cropH").value = oldW;
    $("cropX").value = 0; $("cropY").value = 0;
  }
  showOriginal();
}
$("rotateLeft").addEventListener("click",()=>rotate(-90));
$("rotateRight").addEventListener("click",()=>rotate(90));
function canvasBlob(target,quality) {
  return new Promise(resolve=>canvas.toBlob(resolve,target,quality));
}
async function processImage() {
  if (!sourceImage) return;
  const outW = Number($("widthInput").value);
  const outH = Number($("heightInput").value);
  if (!Number.isInteger(outW)||!Number.isInteger(outH)||outW<1||outH<1||outW>12000||outH>12000) {
    setMessage("Enter valid output dimensions between 1 and 12000 pixels.",true); return;
  }
  const sx=Number($("cropX").value), sy=Number($("cropY").value);
  const sw=Number($("cropW").value), sh=Number($("cropH").value);
  if (![sx,sy,sw,sh].every(Number.isFinite)||sx<0||sy<0||sw<1||sh<1||sx+sw>sourceImage.naturalWidth||sy+sh>sourceImage.naturalHeight) {
    setMessage("Crop area is outside the original image. Check the crop values.",true); return;
  }
  const button=$("processButton");
  button.disabled=true; button.textContent="Processing…";
  $("downloadButton").disabled=true;
  try {
    const work=document.createElement("canvas");
    work.width=outW; work.height=outH;
    const c=work.getContext("2d");
    c.imageSmoothingEnabled=true; c.imageSmoothingQuality="high";
    const rotated = Math.abs(rotation % 180) === 90;
    const drawW = rotated ? sourceImage.naturalHeight : sourceImage.naturalWidth;
    const drawH = rotated ? sourceImage.naturalWidth : sourceImage.naturalHeight;
    const temp=document.createElement("canvas");
    temp.width=drawW; temp.height=drawH;
    const t=temp.getContext("2d");
    t.translate(drawW/2,drawH/2);t.rotate(rotation*Math.PI/180);
    t.drawImage(sourceImage,-sourceImage.naturalWidth/2,-sourceImage.naturalHeight/2);
    const maxX= Math.min(sx,drawW-1), maxY=Math.min(sy,drawH-1);
    const cropW=Math.min(sw,drawW-maxX), cropH=Math.min(sh,drawH-maxY);
    c.drawImage(temp,maxX,maxY,cropW,cropH,0,0,outW,outH);
    const type=$("format").value;
    let quality=Number($("quality").value)/100;
    const maxKB=Number($("maxSize").value);
    let blob=await new Promise(resolve=>work.toBlob(resolve,type,quality));
    if (!blob) throw new Error("This output format is not supported by your browser.");
    if (type!=="image/png" && maxKB>0 && blob.size>maxKB*1024) {
      let low=0.05, high=quality, best=null;
      for(let i=0;i<9;i++){
        const mid=(low+high)/2;
        const attempt=await new Promise(resolve=>work.toBlob(resolve,type,mid));
        if(attempt && attempt.size<=maxKB*1024){best=attempt;low=mid;}
        else high=mid;
      }
      if(best) blob=best;
    }
    processedBlob=blob;
    $("downloadButton").disabled=false;
    $("previewStatus").textContent="PROCESSED";
    $("dimensions").textContent=outW+" × "+outH+" px";
    $("fileSize").textContent=formatBytes(blob.size);
    const previewUrl=URL.createObjectURL(blob);
    const preview=new Image();
    preview.onload=()=>{canvas.width=outW;canvas.height=outH;ctx.clearRect(0,0,outW,outH);ctx.drawImage(preview,0,0);URL.revokeObjectURL(previewUrl);};
    preview.src=previewUrl;
    if(type==="image/png" && maxKB>0 && blob.size>maxKB*1024) setMessage("PNG does not support quality-based compression. The result is larger than your requested size.",true);
    else if(maxKB>0 && blob.size>maxKB*1024) setMessage("Image processed, but the requested maximum size could not be reached. Try smaller dimensions.",true);
    else setMessage("Image processed successfully. Your file is ready to export.");
  } catch(e) {setMessage(e.message||"Image processing failed.",true);}
  finally {button.disabled=false;button.textContent="Process image";}
}
$("processButton").addEventListener("click",processImage);
$("downloadButton").addEventListener("click",()=>{
  if(!processedBlob)return;
  const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[$("format").value];
  const base=(sourceFile?sourceFile.name.replace(/\.[^.]+$/,""):"formfit-image");
  const url=URL.createObjectURL(processedBlob);
  const a=document.createElement("a");a.href=url;a.download=base+"-formfit."+ext;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
});
function openPicker(){$("fileInput").click();}
$("browseButton").addEventListener("click",openPicker);
$("openTop").addEventListener("click",()=>{
 if (!$("pdfPage") || $("pdfPage").hidden) openPicker();
});
$("fileInput").addEventListener("change",e=>{if(e.target.files[0])loadFile(e.target.files[0]);e.target.value="";});
const drop=$("dropArea");
drop.addEventListener("dragover",e=>{e.preventDefault();drop.style.outline="2px dashed #5686c7";});
drop.addEventListener("dragleave",()=>drop.style.outline="");
drop.addEventListener("drop",e=>{e.preventDefault();drop.style.outline="";if(e.dataTransfer.files[0])loadFile(e.dataTransfer.files[0]);});
$("resetAll").addEventListener("click",()=>{
  sourceImage=null;sourceFile=null;processedBlob=null;rotation=0;
  canvas.hidden=true;$("emptyState").hidden=false;$("fileInput").value="";
  $("fileLabel").textContent="No file opened";$("previewStatus").textContent="EMPTY";
  $("dimensions").textContent="No image loaded";$("fileSize").textContent="";
  $("processButton").disabled=true;$("downloadButton").disabled=true;
  setMessage("Workspace reset. Open an image to begin.");
});
const pages={
 image:["Image Studio","IMAGE WORKSPACE","Prepare photographs and signatures.","▧","Image workspace",""],
 pdf:["PDF Studio","DOCUMENT WORKSPACE","Work with PDF documents and pages.","▤","PDF workspace","PDF importing, merging, splitting, page reordering and compression will be implemented in this workspace."],
 requirements:["Form Requirements","APPLICATION PREPARATION","Prepare files to match exact application rules.","☷","Form requirements","Choose a file requirement such as dimensions, format and maximum file size. The guided preparation workflow will be built here."],
 batch:["Batch Processing","MULTI-FILE WORKSPACE","Prepare multiple files in one workflow.","▦","Batch processing","Add multiple files, apply consistent settings and export the prepared files together. Batch processing will be built here."]
};
document.querySelectorAll(".nav").forEach(button=>button.addEventListener("click",()=>{
 const page=button.dataset.page;
 document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b===button));
 $("imagePage").hidden=page!=="image";$("otherPage").hidden=page==="image";
 $("crumb").textContent=pages[page][0];
 if(page!=="image"){
  $("otherTitle").textContent=pages[page][0];$("otherEyebrow").textContent=pages[page][1];
  $("otherDescription").textContent=pages[page][2];$("otherSymbol").textContent=pages[page][3];
  $("otherHeading").textContent=pages[page][4];$("otherText").textContent=pages[page][5];
 }
}));
