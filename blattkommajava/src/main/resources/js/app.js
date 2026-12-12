"use strict";

element("template").addEventListener("input", (event) => {
    const input = event.target;
    if (!Object.hasOwn(defaultTemplate, input.id)) return;
    const value =
        input.type === "checkbox"
            ? input.checked
            : input.type === "number"
              ? input.valueAsNumber
              : input.value;
    template = cleanTemplate({ ...template, [input.id]: value });
    if (input.id === "testMode") renderEditor();
    if (input.id === "font") refreshFontList();
    changed();
});

element("template").addEventListener("change", syncTemplate);
async function copyTemplateLink() {
    const field = element("link");
    field.value = templateLink();
    try {
        await navigator.clipboard.writeText(field.value);
    } catch {
        element("linkDialog").showModal();
        field.focus();
        field.select();
    }
}

element("shareLayout").addEventListener("click", copyTemplateLink);
element("resetTemplate").addEventListener("click", () => {
    template = { ...defaultTemplate };
    syncTemplate();
    renderEditor();
    changed();
});

for (const key of ["title", "subtitle", "instructions", "filename"]) {
    element(key).addEventListener("input", (event) => {
        sheet[key] = event.target.value;
        changed();
    });
}

element("filename").addEventListener("blur", syncFilename);

function addBlock(type) {
    if (sheet.blocks.length >= 500) {
        alert("Ein Arbeitsblatt kann bis zu 500 Inhaltsblöcke enthalten.");
        return;
    }
    sheet.blocks.push({
        type,
        text: "",
        lines: type === "answer" ? 4 : 0,
        style: "lines",
    });
    changed();
    renderEditor();
    const article = element("blocks").lastElementChild;
    (
        article.querySelector("input:not([type=checkbox]), textarea") || article
    ).focus({ preventScroll: true });
    article.scrollIntoView({ block: "start" });
}

element("add").addEventListener("click", (event) => {
    const type = event.target.dataset.add;
    if (type) {
        element("blockMenu").open = false;
        addBlock(type);
    }
});

element("chooseLogo").addEventListener("click", () =>
    element("logoFile").click(),
);

element("removeLogo").addEventListener("click", () => {
    template.logo = "";
    syncLogo();
    changed();
});

element("logoFile").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    if (
        !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(
            file.type,
        )
    ) {
        alert("Wähle ein Logo im PNG-, JPEG-, WebP- oder GIF-Format.");
        return;
    }
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const scale = Math.min(1, 150 / image.width, 100 / image.height);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        let logo = canvas.toDataURL("image/png");
        if (logo.length > 28000) {
            context.globalCompositeOperation = "destination-over";
            context.fillStyle = "#fff";
            context.fillRect(0, 0, canvas.width, canvas.height);
            logo = canvas.toDataURL("image/jpeg", 0.82);
        }
        logo = cleanTemplate({ ...template, logo }).logo;
        if (!logo)
            throw new Error(
                "Das Logo konnte nicht in der Vorlage gespeichert werden.",
            );
        template.logo = logo;
        syncLogo();
        changed();
    } catch (error) {
        alert(error.message || "Das Logo konnte nicht gelesen werden.");
    } finally {
        URL.revokeObjectURL(url);
    }
});

element("preview").addEventListener("click", showPreview);
const loadFonts = element("loadFonts");
if (typeof window.queryLocalFonts === "function") {
    loadFonts.hidden = false;
    loadFonts.addEventListener("click", async () => {
        try {
            localFontNames = (await window.queryLocalFonts()).map(
                (font) => font.family,
            );
            refreshFontList();
        } catch (error) {
            if (error.name !== "NotAllowedError")
                alert(
                    "Die installierten Schriften konnten nicht geladen werden.",
                );
        }
    });
}

for (const [buttonId, dialogId] of [
    ["openLayout", "layoutDialog"],
    ["openCheatSheet", "cheatDialog"],
    ["openAbout", "aboutDialog"],
]) {
    element(buttonId).addEventListener("click", () =>
        element(dialogId).showModal(),
    );
}

const menus = ["fileMenu", "formulaMenu", "blockMenu"].map(element);
for (const menu of menus) {
    menu.addEventListener("toggle", () => {
        if (!menu.open) return;
        for (const other of menus) {
            if (other !== menu) other.open = false;
        }
        const popup = menu.querySelector("div");
        menu.style.setProperty("--menu-shift", "0px");
        const overflow =
            popup.getBoundingClientRect().right -
            document.documentElement.clientWidth +
            8;
        if (overflow > 0)
            menu.style.setProperty("--menu-shift", -overflow + "px");
    });
}

setupEditorTools();
element("focusPreview").addEventListener("click", showPreview);
window.addEventListener("focus", () => {
    const hasPreview = Boolean(previewWindow && !previewWindow.closed);
    element("preview").hidden = hasPreview;
    element("focusPreview").hidden = !hasPreview;
});

const fileActions = {
    open: () => element("file").click(),
    openTemplate: () => element("templateFile").click(),
    saveClean: savePdf,
    saveMarkdown,
    saveTemplate,
};

for (const [id, action] of Object.entries(fileActions)) {
    element(id).addEventListener("click", () => {
        element("fileMenu").open = false;
        action();
    });
}

if (typeof ResizeObserver !== "undefined") {
    const menu = document.querySelector(".menu-bar");
    new ResizeObserver(() =>
        document.documentElement.style.setProperty(
            "--sidebar-top",
            menu.offsetHeight + 10 + "px",
        ),
    ).observe(menu);
}

async function openMarkdownFile(event, asTemplate) {
    const input = event.target;
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (
            bytes[0] === 37 &&
            bytes[1] === 80 &&
            bytes[2] === 68 &&
            bytes[3] === 70
        ) {
            throw new Error("Öffne zum Bearbeiten die Markdown-Datei.");
        }
        const text = readUtf8.decode(bytes);
        const restored = asTemplate
            ? readMarkdownTemplate(text)
            : markdownProject(text, file.name);
        if (
            dirty &&
            !confirm(
                "Ungespeicherte Änderungen verwerfen und die Datei öffnen?",
            )
        )
            return;
        sheet = restored.sheet;
        template = restored.template;
        editVersion++;
        dirty = false;
        syncTemplate();
        syncSheet();
    } catch (error) {
        alert(error.message);
    }
}

element("file").addEventListener("change", (event) =>
    openMarkdownFile(event, false),
);

element("templateFile").addEventListener("change", (event) =>
    openMarkdownFile(event, true),
);

window.addEventListener("beforeunload", (event) => {
    if (!dirty) return;
    event.preventDefault();
    event.returnValue = "";
});

function decodeTemplateLink(hash) {
    const match = /^#vorlage=([A-Za-z0-9_-]+)$/.exec(hash);
    if (!match || match[1].length > 50000)
        throw new Error("Ungültiger Vorlagenlink.");
    const source = JSON.parse(
        readUtf8.decode(
            decodeBase64(match[1].replaceAll("-", "+").replaceAll("_", "/")),
        ),
    );
    if (!source || typeof source !== "object" || Array.isArray(source))
        throw new Error("Ungültiger Vorlagenlink.");
    return cleanTemplate(source);
}

if (location.hash.startsWith("#vorlage=")) {
    try {
        template = decodeTemplateLink(location.hash);
    } catch {
        alert("Der Vorlagenlink konnte nicht gelesen werden.");
    }
}

syncTemplate();
syncSheet();
