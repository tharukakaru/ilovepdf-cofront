# iLovePDF Cofront

Browser-based PDF tools operated by Codegen Organization. Independent service, not affiliated with the original iLovePDF product. The logo retains red lettering and a black heart.

Live: https://tharukakaru.github.io/ilovepdf-cofront/

## Development

Run `npm start` and open http://127.0.0.1:5173. Runtime libraries are bundled locally; no backend, API key or document upload is required. A modern browser is required.

For dependency updates: `npm ci`, then `npm run vendor`. Verify with `npm run check` and `npm test`. `node scripts/fixtures.cjs` generates sample input files for browser checks.

## Working tools and limitations

| Tools | Behavior |
| --- | --- |
| Merge, split, organize | Copy and reorder PDF pages; split exports selected pages as one PDF |
| Rotate, watermark, numbering | Rotate pages; add Latin text watermarks or page numbers |
| JPG/PNG and scan to PDF | Combine images into PDF pages; no camera capture or OCR |
| PDF to JPG | Page images, packaged as ZIP for multiple pages |
| PDF to Word | Editable DOCX text; no original images, tables or layout |
| PDF to Excel | Approximate text rows, one worksheet per page; not reliable table reconstruction |
| PDF to PowerPoint | Page images in a PPTX; content is not editable text |
| Word to PDF | DOCX text reflowed into image-based PDF pages; no legacy DOC |
| Excel to PDF | XLSX/XLS/CSV values as text rows; no charts or spreadsheet formatting |
| PowerPoint to PDF | PPTX text as PDF pages; no original graphics or layout |
| HTML to PDF | Local HTML/TXT text; scripts, styles, images and remote URLs ignored |
| PDF to Markdown | Selectable text with page headings |
| Compression | Lossy page rasterization; removes selectable text, links and forms; returns original if smaller |
| Edit and sign | Add text to first page or typed signature to last page; not certified digital signing |
| Crop | Equal margins on all pages; hidden content is not securely removed |
| Compare | Selectable-text comparison of exactly two PDFs; no visual diff |
| Repair | Attempt to parse and rewrite a readable PDF; cannot recover severe corruption |

OCR, password unlocking/protection, PDF/A, secure redaction, PDF forms, AI summarization, translation and workflows are unavailable and visibly labeled. Scanned PDFs need OCR before text export. Login, signup and information dialogs retain the Codegen message and do not create accounts.

Limits: 50 MB per file / 100 MB total, 150 pages for image conversions, 300 pages for text-import PDFs. Large documents may be slow on mobile.

## Hosting and validation

GitHub Pages serves the main branch root. Vercel can also serve the static project with output directory `.` and no build command.

Automated PDF round-trip checks cover ranges, merge, reorder, rotation, crop, annotations, signatures, numbering and invalid input. Browser checks cover PDF/DOCX/XLSX/PPTX/HTML conversions. Sample success does not guarantee perfect extraction from every document.

Dependency versions are locked in package-lock.json. Bundled libraries, fonts, character maps and license notices are in assets/.
