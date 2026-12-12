"use strict";

const maxProjectSize = 12 * 1024 * 1024;

function pdfStream(dictionary, data) {
    return [
        "<< " + dictionary + " /Length " + data.length + " >>\nstream\n",
        data,
        "\nendstream",
    ];
}

function buildPdf(images) {
    const objects = [null];
    const reserve = () => objects.push(null) - 1;
    const add = (...parts) => objects.push(parts) - 1;
    const catalog = reserve();
    const pages = reserve();
    const kids = [];
    for (const image of images) {
        const imageId = add(
            ...pdfStream(
                "/Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Width " +
                    image.width +
                    " /Height " +
                    image.height,
                image.bytes,
            ),
        );
        const drawing = utf8.encode(
            "q\n" +
                page.width +
                " 0 0 " +
                page.height +
                " 0 0 cm\n/Sheet Do\nQ\n",
        );
        const content = add(...pdfStream("", drawing));
        kids.push(
            add(
                "<< /Type /Page /Parent " +
                    pages +
                    " 0 R /MediaBox [0 0 " +
                    page.width +
                    " " +
                    page.height +
                    "] /Resources << /XObject << /Sheet " +
                    imageId +
                    " 0 R >> >> /Contents " +
                    content +
                    " 0 R >>",
            ),
        );
    }
    objects[catalog] = ["<< /Type /Catalog /Pages " + pages + " 0 R >>"];
    objects[pages] = [
        "<< /Type /Pages /Count " +
            kids.length +
            " /Kids [" +
            kids.map((id) => id + " 0 R").join(" ") +
            "] >>",
    ];

    const chunks = [];
    let length = 0;
    function append(part) {
        const bytes = typeof part === "string" ? utf8.encode(part) : part;
        chunks.push(bytes);
        length += bytes.length;
    }
    append("%PDF-1.7\n");
    append(Uint8Array.of(37, 226, 227, 207, 211, 10));
    const offsets = [0];
    for (let id = 1; id < objects.length; id++) {
        offsets.push(length);
        append(id + " 0 obj\n");
        for (const part of objects[id]) append(part);
        append("\nendobj\n");
    }
    const xref = length;
    append("xref\n0 " + objects.length + "\n0000000000 65535 f \n");
    offsets
        .slice(1)
        .forEach((offset) =>
            append(String(offset).padStart(10, "0") + " 00000 n \n"),
        );
    append(
        "trailer\n<< /Size " +
            objects.length +
            " /Root " +
            catalog +
            " 0 R >>\nstartxref\n" +
            xref +
            "\n%%EOF\n",
    );
    return new Blob(chunks, { type: "application/pdf" });
}

function normalizeProject(data) {
    if (
        data?.version !== 1 ||
        typeof data.sheet?.title !== "string" ||
        typeof data.sheet.subtitle !== "string" ||
        !Array.isArray(data.sheet.blocks) ||
        data.sheet.blocks.length > 500 ||
        !data.template ||
        typeof data.template !== "object"
    ) {
        throw new Error(
            "Das Arbeitsblattformat ist ungültig oder wird nicht unterstützt.",
        );
    }
    return {
        template: cleanTemplate(data.template),
        sheet: {
            title: data.sheet.title.slice(0, 160),
            subtitle: data.sheet.subtitle.slice(0, 200),
            instructions:
                typeof data.sheet.instructions === "string"
                    ? data.sheet.instructions.slice(0, 1800)
                    : "",
            filename: markdownFilename(data.sheet.filename),
            blocks: data.sheet.blocks.map((block) => {
                if (
                    !block ||
                    !Object.hasOwn(blockLabels, block.type) ||
                    typeof block.text !== "string"
                ) {
                    throw new Error(
                        "Die Datei enthält einen ungültigen Inhaltsblock.",
                    );
                }
                return {
                    type: block.type,
                    text: block.text.slice(0, 20000),
                    lines: Number.isInteger(block.lines)
                        ? Math.min(80, Math.max(0, block.lines))
                        : 0,
                    style: ["grid", "dots", "blank"].includes(block.style)
                        ? block.style
                        : "lines",
                    heading:
                        typeof block.heading === "string"
                            ? block.heading.slice(0, 180)
                            : "",
                    hidden: block.type === "task" && block.hidden === true,
                    points:
                        block.type === "task" ? pointValue(block.points) : null,
                    images:
                        block.type === "task"
                            ? cleanTaskImages(block.images)
                            : [],
                };
            }),
        },
    };
}

function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function markdownFilename(value) {
    const name =
        typeof value === "string"
            ? value
                  .trim()
                  .replace(/(?:\.template)?\.(?:md|markdown|pdf)$/i, "")
                  .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
                  .slice(0, 160)
                  .trim()
            : "";
    return name ? name + ".md" : untitledFilename;
}

function syncFilename() {
    sheet.filename = markdownFilename(sheet.filename);
    element("filename").value = sheet.filename;
}

function exportName() {
    return markdownFilename(sheet.filename).slice(0, -3);
}

function encodeBase64(bytes) {
    const chunks = [];
    for (let i = 0; i < bytes.length; i += 8192)
        chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
    return btoa(chunks.join(""));
}

function decodeBase64(value) {
    return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

const markdownFormat = "worksheet-v2";
const templateFormat = "worksheet-template-v1";

// Der Markdown-Kopf enthält skalare Werte. HTML-Kommentare grenzen die Blöcke im Text ab.
function readMarkdownHeader(text) {
    const match = /^\uFEFF?---\n([\s\S]*?)\n---(?:\n|$)/.exec(text);
    if (!match)
        throw new Error(
            "Diese Markdown-Datei enthält keinen Arbeitsblatt-Kopf.",
        );
    const fields = Object.create(null);
    const layout = Object.create(null);
    let inLayout = false;
    for (const line of match[1].split("\n")) {
        if (!line.trim() || /^\s*#/.test(line)) continue;
        if (line === "layout:") {
            inLayout = true;
            continue;
        }
        const field = /^( *)([A-Za-z][A-Za-z0-9]*): *(.*)$/.exec(line);
        if (!field || (field[1] && !inLayout))
            throw new Error("Ungültiges Feld im Markdown-Kopf: " + line);
        const [, indent, key, raw] = field;
        if (!indent) inLayout = false;
        let value;
        try {
            value = JSON.parse(raw);
        } catch {
            value = raw;
        }
        (indent ? layout : fields)[key] = value;
    }
    return { fields, layout, body: text.slice(match[0].length) };
}

function markdownProject(text, filename = untitledFilename) {
    if (text.length > maxProjectSize + 1024 * 1024)
        throw new Error("Das Arbeitsblatt ist zu groß.");
    const { fields, layout, body } = readMarkdownHeader(
        text.replace(/\r\n/g, "\n"),
    );
    if (
        fields.format !== markdownFormat ||
        typeof fields.boundary !== "string" ||
        !/^worksheet-[0-9]+$/.test(fields.boundary)
    ) {
        throw new Error(
            "Diese Markdown-Datei verwendet ein anderes Arbeitsblattformat.",
        );
    }
    const marker = new RegExp(
        "^<!-- " + fields.boundary + ":([a-z-]+)(?: (.*))? -->$",
        "gm",
    );
    const tags = [...body.matchAll(marker)];
    const blocks = [];
    let instructions = "";
    let block = null;
    for (let index = 0; index < tags.length; index++) {
        const tag = tags[index];
        const action = tag[1];
        const next = tags[index + 1];
        const between = () => {
            if (!next)
                throw new Error("Ein Markdown-Abschnitt endet unerwartet.");
            return body
                .slice(tag.index + tag[0].length, next.index)
                .replace(/^\n|\n$/g, "");
        };
        if (
            action === "instructions" &&
            !block &&
            next?.[1] === "end-instructions"
        ) {
            instructions = between();
            index++;
        } else if (action === "block" && !block) {
            const metadata = JSON.parse(tag[2]);
            if (!metadata || !Object.hasOwn(blockLabels, metadata.type))
                throw new Error("Unbekannter Markdown-Block.");
            block = {
                ...metadata,
                text: "",
                images: [],
                lines: 0,
                style: "lines",
            };
        } else if (action === "text" && block && next?.[1] === "end-text") {
            const source = between();
            block.text =
                block.type === "formula"
                    ? source.replace(/^\$\$\n([\s\S]*)\n\$\$$/, "$1")
                    : source;
            index++;
        } else if (
            action === "image" &&
            block?.type === "task" &&
            next?.[1] === "end-image"
        ) {
            const metadata = JSON.parse(tag[2]);
            const image =
                /\]\((data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2})\)$/.exec(
                    between(),
                );
            if (!image)
                throw new Error("Ein Markdown-Bild fehlt oder ist ungültig.");
            block.images.push({ ...metadata, data: image[1] });
            index++;
        } else if (action === "writing-area" && block) {
            const area = JSON.parse(tag[2]);
            block.lines = area.lines;
            block.style = area.style;
        } else if (action === "end-block" && block) {
            blocks.push(block);
            block = null;
        } else {
            throw new Error("Ungültige Reihenfolge der Markdown-Abschnitte.");
        }
    }
    if (block) throw new Error("Ein Markdown-Block wurde nicht abgeschlossen.");
    return normalizeProject({
        version: 1,
        template: layout,
        sheet: {
            title: fields.title,
            subtitle: fields.subtitle,
            filename,
            instructions,
            blocks,
        },
    });
}

function markdownHeader(format, fields) {
    return [
        "---",
        "format: " + JSON.stringify(format),
        ...Object.entries(fields).map(
            ([key, value]) => key + ": " + JSON.stringify(value),
        ),
        "layout:",
        ...Object.entries(template).map(
            ([key, value]) => "  " + key + ": " + JSON.stringify(value),
        ),
        "---",
    ].join("\n");
}

function markdownTemplate() {
    return (
        markdownHeader(templateFormat, {
            title: sheet.title,
            subtitle: sheet.subtitle,
            instructions: sheet.instructions,
        }) + "\n"
    );
}

function readMarkdownTemplate(text) {
    if (text.length > maxProjectSize)
        throw new Error("Die Vorlage ist zu groß.");
    const { fields, layout } = readMarkdownHeader(text.replace(/\r\n/g, "\n"));
    if (fields.format !== templateFormat)
        throw new Error("Wähle eine gespeicherte Vorlagedatei.");
    const sheet = newSheet();
    if (typeof fields.title === "string")
        sheet.title = fields.title.slice(0, 160);
    if (typeof fields.subtitle === "string")
        sheet.subtitle = fields.subtitle.slice(0, 200);
    if (typeof fields.instructions === "string")
        sheet.instructions = fields.instructions.slice(0, 1800);
    return { sheet, template: cleanTemplate(layout) };
}

function markdownDocument() {
    const source = JSON.stringify({ sheet, template });
    let counter = 1;
    while (source.includes("<!-- worksheet-" + counter + ":")) counter++;
    const boundary = "worksheet-" + counter;
    const marker = (name, data) =>
        "<!-- " +
        boundary +
        ":" +
        name +
        (data === undefined
            ? ""
            : " " + JSON.stringify(data).replaceAll(">", "\\u003e")) +
        " -->";
    const region = (name, content, data) =>
        marker(name, data) + "\n" + content + "\n" + marker("end-" + name);
    const escaped = (value) =>
        value
            .replace(/[\r\n]/g, " ")
            .replace(/[\\[\]*_<>]/g, (character) => "\\" + character);
    const header = markdownHeader(markdownFormat, {
        boundary,
        title: sheet.title,
        subtitle: sheet.subtitle,
    });
    const content = [];
    if (sheet.title) content.push("# " + escaped(sheet.title));
    if (sheet.subtitle) content.push(escaped(sheet.subtitle));
    if (sheet.instructions)
        content.push(region("instructions", sheet.instructions));
    let number = 0;
    let totalPoints = 0;
    for (const block of sheet.blocks) {
        const data = { type: block.type };
        if (block.heading) data.heading = block.heading;
        if (block.hidden) data.hidden = true;
        const points = block.type === "task" ? pointValue(block.points) : null;
        if (points !== null) data.points = points;
        const lines = [marker("block", data)];
        if (block.hidden) {
            lines.push("<details>\n<summary>Ausgeblendete Aufgabe</summary>");
        } else if (block.type === "task") {
            number++;
            totalPoints += points ?? 0;
        }
        const title = [
            taskHeading(block, block.hidden ? "" : number),
            template.testMode ? taskPointsLabel(points) : "",
        ]
            .filter(Boolean)
            .join(" ");
        if (title) lines.push("## " + escaped(title));
        if (block.text) {
            const text =
                block.type === "formula"
                    ? "$$\n" + block.text + "\n$$"
                    : block.text;
            lines.push(region("text", text));
        }
        for (const image of block.images || []) {
            const { data, name, scale, align } = image;
            lines.push(
                region("image", "![" + escaped(name) + "](" + data + ")", {
                    name,
                    scale,
                    align,
                }),
            );
        }
        if (block.lines)
            lines.push(
                marker("writing-area", {
                    style: block.style || "lines",
                    lines: block.lines,
                }),
            );
        if (block.hidden) lines.push("</details>");
        lines.push(marker("end-block"));
        content.push(lines.join("\n\n"));
    }
    const scores = activeScoreFields(totalPoints);
    if (scores.length)
        content.push(
            scores
                .map(([label, value]) => label + ": " + (value || "________"))
                .join("  \n"),
        );
    return header + "\n\n" + content.join("\n\n") + "\n";
}

function saveMarkdown() {
    try {
        const markdown = markdownDocument();
        if (utf8.encode(markdown).length > maxProjectSize + 1024 * 1024)
            throw new Error("Das Arbeitsblatt ist zu groß.");
        syncFilename();
        download(
            new Blob([markdown], { type: "text/markdown;charset=utf-8" }),
            sheet.filename,
        );
        dirty = false;
    } catch (error) {
        alert(error.message);
    }
}

function saveTemplate() {
    syncFilename();
    download(
        new Blob([markdownTemplate()], { type: "text/markdown;charset=utf-8" }),
        exportName() + ".template.md",
    );
}

async function savePdf() {
    const control = element("saveClean");
    control.disabled = true;
    try {
        while (true) {
            const version = editVersion;
            const currentLogo = logoReady;
            await Promise.all([
                currentLogo,
                ...[...taskImageCache.values()].map((entry) => entry.ready),
            ]);
            if (currentLogo === logoReady && version === editVersion) break;
        }
        const layout = layoutSheet();
        if (layout.issues.length) throw new Error(layout.issues.join("\n"));
        syncFilename();
        const title = exportName();
        const images = [];
        for (let index = 0; index < layout.pages.length; index++) {
            const canvas = pageCanvas(layout, index, 2.45);
            const { width, height } = canvas;
            const blob = await new Promise((resolve) =>
                canvas.toBlob(resolve, "image/jpeg", 0.95),
            );
            canvas.width = canvas.height = 1;
            if (!blob)
                throw new Error(
                    "Eine PDF-Seite konnte nicht gerendert werden.",
                );
            images.push({
                width,
                height,
                bytes: new Uint8Array(await blob.arrayBuffer()),
            });
        }
        const pdf = buildPdf(images);
        download(pdf, title + ".pdf");
    } catch (error) {
        alert(error.message);
    } finally {
        control.disabled = false;
    }
}

function templateLink() {
    const url = new URL(location.href);
    url.hash =
        "vorlage=" +
        encodeBase64(utf8.encode(JSON.stringify(template)))
            .replaceAll("+", "-")
            .replaceAll("/", "_")
            .replace(/=+$/, "");
    return url.href;
}
