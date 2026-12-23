Assignment Builder – Batch 7 (C/C++ formatter integration)

This update preserves the Batch 6 project and adds local ClangFormat support for C and C++ source blocks.

Included:
- C and C++ options in the code-language selector.
- Lazy-loaded ClangFormat ES module and WebAssembly binary.
- Awaited initialization promise to avoid the app/module loading race.
- LLVM-based formatting style using the current code indentation setting.
- Service-worker cache entries for all four ClangFormat runtime files; cache version bumped.

Keep the `libs/clang-format/` directory structure intact. Run the app from a local web server or hosted HTTPS site; opening `index.html` directly with `file://` will not allow ES-module/WASM loading in most browsers.
