"use strict";

(function () {
  function loadConfig() {
    const elem = document.getElementById('pdf-preview-config')
    if (elem) {
      return JSON.parse(elem.getAttribute('data-config'))
    }
    throw new Error('Could not load configuration.')
  }
  function cursorTools(name) {
    if (name === 'hand') {
      return 1
    }
    return 0
  }
  function scrollMode(name) {
    switch (name) {
      case 'vertical':
        return 0
      case 'horizontal':
        return 1
      case 'wrapped':
        return 2
      default:
        return -1
    }
  }
  function spreadMode(name) {
    switch (name) {
      case 'none':
        return 0
      case 'odd':
        return 1
      case 'even':
        return 2
      default:
        return -1
    }
  }
  window.addEventListener('load', async function () {
    const config = loadConfig()
    PDFViewerApplicationOptions.set('cMapUrl', config.cMapUrl)
    PDFViewerApplicationOptions.set('standardFontDataUrl', config.standardFontDataUrl)
    const loadArgs = {
      useWorkerFetch: false,
      cMapUrl: config.cMapUrl,
      cMapPacked: true,
      standardFontDataUrl: config.standardFontDataUrl
    }
    function makeUrl() {
      const sep = config.path.includes('?') ? '&' : '?'
      return config.path + sep + 't=' + Date.now()
    }
    function sleep(ms) {
      return new Promise(resolve => setTimeout(resolve, ms))
    }

    let isReloading = false
    let reloadPending = false

    async function fetchDocumentWithRetry(maxAttempts = 6, delayMs = 500) {
      let lastErr
      for (let i = 0; i < maxAttempts; i++) {
        const loadingTask = pdfjsLib.getDocument(Object.assign({ url: makeUrl() }, loadArgs))
        try {
          const doc = await loadingTask.promise
          return { loadingTask, doc }
        } catch (err) {
          lastErr = err
          try { await loadingTask.destroy() } catch (_) {}
          if (i < maxAttempts - 1) {
            await sleep(delayMs)
          }
        }
      }
      throw lastErr
    }

    async function reloadDocument() {
      if (isReloading) {
        reloadPending = true
        return
      }
      isReloading = true
      try {
        await PDFViewerApplication.initializedPromise
        const { loadingTask, doc } = await fetchDocumentWithRetry()

        const container = document.getElementById('viewerContainer')
        const prevState = {
          scrollTop: container ? container.scrollTop : 0,
          scrollLeft: container ? container.scrollLeft : 0,
          scale: PDFViewerApplication.pdfViewer.currentScaleValue,
          rotation: PDFViewerApplication.pdfViewer.pagesRotation,
          scrollMode: PDFViewerApplication.pdfViewer.scrollMode,
          spreadMode: PDFViewerApplication.pdfViewer.spreadMode,
          sidebarOpen: PDFViewerApplication.pdfSidebar.isOpen,
          sidebarView: PDFViewerApplication.pdfSidebar.activeView,
          cursorTool: PDFViewerApplication.pdfCursorTools.activeTool
        }

        await PDFViewerApplication.close()

        const restoreView = () => {
          PDFViewerApplication.eventBus.off('documentinit', restoreView)
          if (prevState.scale) {
            PDFViewerApplication.pdfViewer.currentScaleValue = prevState.scale
          }
          PDFViewerApplication.pdfViewer.pagesRotation = prevState.rotation
          PDFViewerApplication.pdfViewer.scrollMode = prevState.scrollMode
          PDFViewerApplication.pdfViewer.spreadMode = prevState.spreadMode
          PDFViewerApplication.pdfCursorTools.switchTool(prevState.cursorTool)
          if (prevState.sidebarOpen) {
            PDFViewerApplication.pdfSidebar.switchView(prevState.sidebarView, true)
          } else {
            PDFViewerApplication.pdfSidebar.close()
          }
          if (container) {
            requestAnimationFrame(() => {
              container.scrollTop = prevState.scrollTop
              container.scrollLeft = prevState.scrollLeft
            })
          }
        }
        PDFViewerApplication.eventBus.on('documentinit', restoreView)

        PDFViewerApplication.pdfLoadingTask = loadingTask
        doc._pdfInfo.fingerprints = [config.path]
        PDFViewerApplication.load(doc)
      } catch (err) {
        console.error('vscode-pdf reload failed:', err)
      } finally {
        isReloading = false
        if (reloadPending) {
          reloadPending = false
          reloadDocument()
        }
      }
    }

    const reloadBtn = document.getElementById('reloadPdf')
    if (reloadBtn) {
      reloadBtn.addEventListener('click', () => {
        reloadDocument()
      })
    }

    PDFViewerApplication.initializedPromise.then(() => {
      const defaults = config.defaults
      const optsOnLoad = () => {
        PDFViewerApplication.pdfCursorTools.switchTool(cursorTools(defaults.cursor))
        PDFViewerApplication.pdfViewer.currentScaleValue = defaults.scale
        PDFViewerApplication.pdfViewer.scrollMode = scrollMode(defaults.scrollMode)
        PDFViewerApplication.pdfViewer.spreadMode = spreadMode(defaults.spreadMode)
        if (defaults.sidebar) {
          PDFViewerApplication.pdfSidebar.open()
        } else {
          PDFViewerApplication.pdfSidebar.close()
        }
        PDFViewerApplication.eventBus.off('documentloaded', optsOnLoad)
      }
      PDFViewerApplication.eventBus.on('documentloaded', optsOnLoad)

      PDFViewerApplication.open(makeUrl(), loadArgs)
    })

    window.addEventListener('message', function (event) {
      if (!event.data || event.data.type === 'reload') {
        reloadDocument()
      }
    })
  }, { once: true });

  window.onerror = function (message, source, lineno, colno, error) {
    console.error('vscode-pdf error:', message, source, lineno, colno, error)
  }
}());
