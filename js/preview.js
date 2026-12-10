"use strict";

let previewWindow;
let previewTimer;

function updatePreview() {
    if (!previewWindow || previewWindow.closed) return;
    const doc = previewWindow.document;
    const layout = layoutSheet();
    const content = doc.getElementById("pages");
    const fragment = doc.createDocumentFragment();
    layout.pages.forEach((_, index) => {
        const canvas = pageCanvas(layout, index, 1.35, doc);
        canvas.setAttribute("aria-label", "Arbeitsblatt Seite " + (index + 1));
        fragment.append(canvas);
    });
    content.replaceChildren(fragment);
}

function schedulePreview() {
    if (!previewWindow || previewWindow.closed) return;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(updatePreview, 140);
}

function showPreview() {
    if (previewWindow && !previewWindow.closed) {
        previewWindow.focus();
        updatePreview();
        return;
    }
    previewWindow = window.open("", "_blank", "popup,width=940,height=900");
    if (!previewWindow) {
        alert(
            "Das Vorschaufenster wurde blockiert. Erlaube Pop-ups für diese Seite.",
        );
        return;
    }
    element("focusPreview").hidden = false;
    element("preview").hidden = true;
    const doc = previewWindow.document;
    doc.open();
    doc.write(
        '<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Live-Vorschau: Blattkomma</title><style>' +
            "body{margin:0;background:#e8e4e8;color:#272127;font:15px/1.5 system-ui,sans-serif}" +
            "header{position:sticky;top:0;padding:12px 18px;background:#fff0f8;border-bottom:1px solid #d6bdcb}" +
            "main{display:grid;justify-items:center;gap:18px;padding:18px}" +
            "canvas{display:block;width:min(100%,794px);height:auto;background:white;box-shadow:0 1px 5px #0002}" +
            '</style><body><header><strong>Live-Vorschau:</strong> Änderungen erscheinen automatisch. Kopiere den Vorschau-Link nicht.</header><main id="pages"></main></body></html>',
    );
    doc.close();
    previewWindow.addEventListener(
        "pagehide",
        () => {
            element("focusPreview").hidden = true;
            element("preview").hidden = false;
        },
        { once: true },
    );
    updatePreview();
}
