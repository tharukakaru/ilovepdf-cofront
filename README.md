# iLovePDF university assignment

An independently implemented, responsive recreation of the iLovePDF homepage and tool selection experience. The logo uses red letters and a black heart as requested. Educational project; not affiliated with iLovePDF. Reference: https://www.ilovepdf.com/ (December 13, 2026).

## Run

Run `npm start` and open http://127.0.0.1:5173. No installation or build step is required. `npm run check` checks JavaScript syntax.

## Features

- Responsive homepage, category filters, tool menu, upload pages, drag and drop, removable file selection, accessible modal dialogs.
- Local PDF merge, page extraction and ordering, rotation, text watermarking, page numbering and JPG/PNG to PDF using pdf-lib 1.17.1.
- All processing stays in the browser. No accounts, payments, tracking or file uploads.
- Other tools are explicitly labeled interface demonstrations; advanced conversion, compression, OCR, signing, AI and security backends are not implemented.

This is a close visual recreation, not a pixel-identical copy. Card descriptions are newly written and icons are original inline SVGs. Lower sections and account dialogs are simplified for the assignment.

## Deployment

Static files can be hosted with GitHub Pages from the root of the main branch. For Vercel, import the repository, choose Other, leave the build command empty and set the output directory to `.`.

## Dependency

Bundled pdf-lib v1.17.1, MIT license: https://github.com/Hopding/pdf-lib/blob/v1.17.1/LICENSE.md
