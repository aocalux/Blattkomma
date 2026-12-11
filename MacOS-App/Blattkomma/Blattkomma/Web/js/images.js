"use strict";

let logoImage;
let logoSource = "";
let logoReady = Promise.resolve();

function syncLogo() {
    const thumbnail = element("logoPreview");
    thumbnail.hidden = !template.logo;
    element("removeLogo").hidden = !template.logo;
    element("chooseLogo").textContent = template.logo
        ? "Logo ersetzen"
        : "Logo hinzufügen";
    if (logoSource === template.logo) return;
    logoSource = template.logo;
    logoImage = null;
    if (!logoSource) {
        thumbnail.removeAttribute("src");
        logoReady = Promise.resolve();
        return;
    }
    thumbnail.src = logoSource;
    const image = new Image();
    image.src = logoSource;
    const source = logoSource;
    logoReady = image
        .decode()
        .then(() => {
            if (logoSource === source) {
                logoImage = image;
                schedulePreview();
            }
        })
        .catch(() => {
            if (logoSource === source) thumbnail.hidden = true;
        });
}

const taskImageCache = new Map();
const taskImageLimit = 8;

function syncTaskImages() {
    const sources = new Set(
        sheet.blocks.flatMap((block) =>
            (block.images || []).map((image) => image.data),
        ),
    );
    for (const data of taskImageCache.keys()) {
        if (!sources.has(data)) taskImageCache.delete(data);
    }
    for (const data of sources) {
        if (taskImageCache.has(data)) continue;
        const image = new Image();
        const entry = { image: null };
        image.src = data;
        entry.ready = image
            .decode()
            .then(() => {
                entry.image = image;
                schedulePreview();
            })
            .catch(() => {});
        taskImageCache.set(data, entry);
    }
}

async function encodeTaskImage(file) {
    if (
        !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(
            file.type,
        )
    ) {
        throw new Error(
            "Wähle ein Bild im PNG-, JPEG-, WebP- oder GIF-Format.",
        );
    }
    const url = URL.createObjectURL(file);
    try {
        const source = new Image();
        source.src = url;
        await source.decode();
        const ratio = Math.min(1, 1400 / Math.max(source.width, source.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(source.width * ratio));
        canvas.height = Math.max(1, Math.round(source.height * ratio));
        const context = canvas.getContext("2d");
        context.drawImage(source, 0, 0, canvas.width, canvas.height);
        let data = canvas.toDataURL("image/png");
        if (data.length > 1800000 || file.type === "image/jpeg") {
            context.globalCompositeOperation = "destination-over";
            context.fillStyle = "#fff";
            context.fillRect(0, 0, canvas.width, canvas.height);
            data = canvas.toDataURL("image/jpeg", 0.91);
        }
        const [image] = cleanTaskImages([{ data, name: file.name }]);
        if (!image)
            throw new Error("Das Bild konnte nicht eingebettet werden.");
        return image;
    } finally {
        URL.revokeObjectURL(url);
    }
}

function taskImagesEditor(block) {
    const root = document.createElement("div");
    root.className = "task-assets";
    const gallery = document.createElement("div");
    gallery.className = "task-images";
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/webp,image/gif";
    input.multiple = true;
    input.hidden = true;
    function refresh() {
        gallery.replaceChildren();
        for (const image of block.images || []) {
            const figure = document.createElement("figure");
            const thumbnail = document.createElement("img");
            thumbnail.src = image.data;
            thumbnail.alt = image.name;
            const caption = document.createElement("figcaption");
            caption.textContent = image.name;
            const scaleLabel = document.createElement("label");
            scaleLabel.textContent = "Größe (%)";
            const scale = document.createElement("input");
            scale.type = "number";
            scale.min = 5;
            scale.max = 100;
            scale.step = 1;
            scale.value = image.scale;
            scale.addEventListener("change", () => {
                image.scale = Math.min(
                    100,
                    Math.max(5, scale.valueAsNumber || 100),
                );
                scale.value = image.scale;
                changed();
            });
            scaleLabel.append(scale);
            const align = document.createElement("select");
            align.setAttribute("aria-label", "Bildausrichtung");
            for (const [value, label] of [
                ["left", "Links"],
                ["center", "Zentriert"],
                ["right", "Rechts"],
            ])
                align.add(new Option(label, value));
            align.value = image.align;
            align.addEventListener("change", () => {
                image.align = align.value;
                changed();
            });
            figure.append(
                thumbnail,
                caption,
                scaleLabel,
                align,
                button(
                    "Entfernen",
                    () => {
                        block.images.splice(block.images.indexOf(image), 1);
                        syncTaskImages();
                        changed();
                        refresh();
                    },
                    "Bild entfernen: " + image.name,
                ),
            );
            gallery.append(figure);
        }
        gallery.hidden = !gallery.childElementCount;
    }
    input.addEventListener("change", async () => {
        const files = Array.from(input.files);
        input.value = "";
        choose.disabled = true;
        try {
            const available = taskImageLimit - (block.images?.length || 0);
            if (files.length > available)
                throw new Error(
                    "Eine Aufgabe kann bis zu " +
                        taskImageLimit +
                        " Bilder enthalten.",
                );
            const images = await Promise.all(files.map(encodeTaskImage));
            if (!sheet.blocks.includes(block)) return;
            const total =
                utf8.encode(JSON.stringify({ version: 1, sheet, template }))
                    .length + JSON.stringify(images).length;
            if (total > maxProjectSize)
                throw new Error(
                    "Die Bilder überschreiten die Speichergröße des Projekts.",
                );
            block.images = [...(block.images || []), ...images];
            syncTaskImages();
            changed();
            refresh();
        } catch (error) {
            alert(error.message);
        } finally {
            choose.disabled = false;
        }
    });
    const choose = button("Bilder hinzufügen", () => input.click());
    root.append(gallery, input, choose);
    refresh();
    return root;
}
