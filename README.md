Assignment Builder – Batch 4

https://applelet.github.io/assignment-builder/

Changes in this batch
- Added PWA support: web app manifest, service worker, offline app-shell caching and install icons.
- Added an Export HTML button that downloads a standalone HTML document containing the current assignment, embedded app CSS, runtime print-margin/spacing rules, and embedded image data already present in the document. Hidden blocks and editor-only controls are excluded.
- Applied a consistent 8px border radius to source-code, code/terminal, image, I/O table and custom content blocks. Quick sections now have a subtle rounded border.
- Custom Box and Quick Section now inherit the selected toolbar heading/body fonts and sizes; subsequent toolbar font/size changes also apply to them.

Files changed
- index.html
- css/styles.css
- js/app.js

New files
- manifest.webmanifest
- sw.js
- icons/icon-192.png
- icons/icon-512.png

PWA setup notes
- PWA installation and service workers require HTTPS or localhost. Opening index.html directly as a file will still run the editor, but PWA install/offline caching will not activate.
- Upload/deploy the entire folder while preserving its folder structure. Open the hosted app in Chrome/Edge and use the browser's Install app / Add to Home Screen option.
- The service worker caches the local app shell and bundled Prettier files. Google Fonts are external and may use fallback fonts while offline.

Checks
- JavaScript syntax checked with Node.js.
- Service worker syntax checked with Node.js.
- Manifest JSON parsed successfully.
- HTML parsed and local file references checked.
- ZIP integrity checked.
- Full interactive browser testing could not be completed in this environment.
