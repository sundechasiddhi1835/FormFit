# FormFit – File Preparation Studio

**An all-in-one file preparation application for photographs, signatures, PDFs and online application requirements.**

FormFit is a browser-based application designed to help users prepare, organise, resize, convert, compress and validate documents before submitting them to examination portals, job applications and other online platforms.

File processing is performed locally in the browser.

## Application Screenshots

### Image Studio
![Image Studio](screenshots/image-studio.png)

### PDF Studio
![PDF Studio](screenshots/pdf-studio.png)

### Form Requirements
![Form Requirements](screenshots/form-requirements.png)

### Batch Processing
![Batch Processing](screenshots/batch-processing.png)

## Features

### 1. Image Studio
- Import and preview images.
- Resize and crop images.
- Rotate images.
- Convert JPG, PNG and WebP formats.
- Adjust image quality.
- Prepare images according to dimensions and file-size requirements.

### 2. PDF Studio
- Open and preview PDF documents.
- Merge multiple PDF files.
- Navigate between pages.
- Rotate and delete pages.
- Reorder PDF pages.
- Export edited PDFs.
- Compress PDFs using image-based processing.
- Offer compressed downloads only when the result is smaller.

**Limitation:** Image-based PDF compression converts pages into images. Selectable text, hyperlinks and interactive PDF features are not preserved in the compressed copy.

### 3. Form Requirements
- Create and save custom document requirement profiles.
- Define accepted file formats.
- Set minimum and maximum file-size limits.
- Specify PDF page-size requirements.
- Set maximum PDF page counts.
- Validate documents against saved profiles.
- Display individual pass and fail results.

### 4. Batch Processing
- Select multiple images.
- Apply common settings to all selected images.
- Resize while maintaining aspect ratio.
- Convert image formats.
- Adjust image quality and target file size.
- Download processed images individually.
- Download all processed images in a ZIP archive.

## Technology Stack

- HTML5
- CSS3
- JavaScript
- PDF.js – PDF rendering and preview
- PDF-Lib – PDF editing and generation
- Python – Local development server
- Git and GitHub – Version control

## Project Structure

```text
FormFit/
├── www/
│   ├── index.html
│   ├── css/
│   ├── js/
│   └── vendor/
├── screenshots/
│   ├── image-studio.png
│   ├── pdf-studio.png
│   ├── form-requirements.png
│   └── batch-processing.png
├── .gitignore
└── README.md
```

## How to Run Locally

**Requirements:** Python 3 and a modern web browser.

1. Clone or download this repository.
2. Open Command Prompt.
3. Navigate to the web application folder:

```cmd
cd www
```

4. Start the local server:

```cmd
python -m http.server 8000
```

5. Open this address in your browser:

```text
http://localhost:8000
```

## Testing and Verification

The following workflows have been manually tested:

- Image import, resizing, rotation and export.
- PDF import, preview, editing and export.
- Merging multiple PDF documents.
- PDF compression with a successful size reduction on a test document.
- Preventing larger compressed downloads.
- Saving requirement profiles.
- Successful and failed PDF validation scenarios.
- PDF page-size validation.
- Batch processing of multiple images.
- Individual downloads and ZIP archive extraction.

### Example PDF Compression Result

| Metric | Result |
|---|---:|
| Original PDF | 351.0 KB |
| Compressed PDF | 190.3 KB |
| Size reduction | 45.8% |

Results depend on the input PDF and compression settings.

## Privacy and Limitations

- File preparation and validation are performed locally in the browser.
- Saved requirement profiles use browser local storage.
- Compression results depend on the source document.
- Image-based PDF compression does not preserve selectable text or interactive features.
- Validation does not guarantee acceptance by an external application portal. Always check its official document specifications.

## Project Goal

FormFit aims to simplify document preparation by bringing commonly required image and PDF operations into one application instead of requiring users to switch between multiple utilities.

## Repository

https://github.com/sundechasiddhi1835/FormFit
