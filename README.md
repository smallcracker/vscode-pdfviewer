# pdf

Display pdf in VSCode.

![screenshot](https://user-images.githubusercontent.com/3643499/84454816-98fcd600-ac96-11ea-822c-3ae1e1599a13.gif)

## Quick Install (from this repository)

Prerequisites: [Node.js](https://nodejs.org/) (with `npm`) and VS Code CLI (`code` in `PATH`).

```bash
git clone https://github.com/smallcracker/vscode-pdfviewer.git
cd vscode-pdfviewer
npm install
npm run package
code --install-extension pdf-1.2.2.vsix --force
```

Then reload VS Code (`Ctrl+Shift+P` -> `Developer: Reload Window`).

> **Note:**
> - If `code` is not in your `PATH`, open VS Code -> Extensions (`Ctrl+Shift+X`) -> click `...` at the top-right -> **Install from VSIX...** -> select the generated `pdf-1.2.2.vsix`.
> - If you previously installed `tomoki1207.pdf` from the VS Code Marketplace, disable **Auto Update** for this extension so your local build is not overwritten.

## Contribute

### Upgrade PDF.js

1. Download latest [Prebuilt(older browsers)](https://mozilla.github.io/pdf.js/getting_started/#download).
1. Extract the ZIP file.
1. Overwrite ./lib/* by extracted directories.
   - If lib/web/viewer.html has changes, apply these changes to HTML template at pdfPreview.ts.
1. To not use sample pdf.
  - Remove sample pdf called `compressed.tracemonkey-pldi-09.pdf`.
  - Remove code about using sample pdf from lib/web/viewer.js.
    ```js
    defaultUrl: {
      value: "", // "compressed.tracemonkey-pldi-09.pdf"
      kind: OptionKind.VIEWER
    },
    ```

## Change log
See [CHANGELOG.md](CHANGELOG.md).

## License
Please see [LICENSE](./LICENSE)
