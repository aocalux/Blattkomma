"use strict";

function moveBlock(from, to) {
    if (from === to || to < 0 || to >= sheet.blocks.length) return;
    const [block] = sheet.blocks.splice(from, 1);
    sheet.blocks.splice(to, 0, block);
    changed();
    renderEditor();
    element("outline").children[to].querySelector("input").focus();
}

let draggedBlock = null;
function renderOutline() {
    const outline = element("outline");
    outline.replaceChildren();
    let number = 0;
    sheet.blocks.forEach((block, index) => {
        const item = document.createElement("li");
        const type =
            block.type === "task" && !block.hidden
                ? "Aufgabe " + ++number
                : blockLabels[block.type];
        const label = [type, block.heading || block.text.trim().split("\n")[0]]
            .filter(Boolean)
            .join(": ");
        const jump = button(
            label + (block.hidden ? " (ausgeblendet)" : ""),
            () => {
                const article = element("blocks").children[index];
                article.focus({ preventScroll: true });
                article.scrollIntoView({ block: "start" });
            },
        );
        jump.title = label;
        jump.draggable = true;
        jump.addEventListener("dragstart", (event) => {
            draggedBlock = block;
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", String(index + 1));
        });
        jump.addEventListener("dragend", () => {
            draggedBlock = null;
            outline
                .querySelectorAll("[data-drop]")
                .forEach((row) => delete row.dataset.drop);
        });
        function after(event) {
            const bounds = item.getBoundingClientRect();
            return event.clientY > bounds.top + bounds.height / 2;
        }
        item.addEventListener("dragover", (event) => {
            if (!draggedBlock) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = "move";
            item.dataset.drop = after(event) ? "after" : "before";
        });
        item.addEventListener("dragleave", (event) => {
            if (
                !item.contains(
                    event.relatedTarget instanceof Node
                        ? event.relatedTarget
                        : null,
                )
            )
                delete item.dataset.drop;
        });
        item.addEventListener("drop", (event) => {
            if (!draggedBlock) return;
            event.preventDefault();
            delete item.dataset.drop;
            const from = sheet.blocks.indexOf(draggedBlock);
            const slot = index + Number(after(event));
            draggedBlock = null;
            if (from >= 0) moveBlock(from, slot - Number(from < slot));
        });
        const position = document.createElement("input");
        position.type = "number";
        position.min = 1;
        position.max = sheet.blocks.length;
        position.step = 1;
        position.setAttribute("aria-label", "Position ändern: " + type);
        position.title = "Position des Blocks ändern";
        position.value = String(index + 1);
        position.addEventListener("change", () => {
            if (!position.value || !position.checkValidity())
                position.value = String(index + 1);
            else moveBlock(index, Number(position.value) - 1);
        });
        item.append(jump, position);
        outline.append(item);
    });
}

let activeEditor = null;
const formattingControls = [];
const insertionControls = [];

function syncEditorTools() {
    const hasField = Boolean(activeEditor?.field.isConnected);
    for (const control of formattingControls) {
        control.disabled = !hasField || activeEditor.type === "formula";
    }
    for (const control of insertionControls) control.disabled = !hasField;
}

// Die Menüleiste bearbeitet das zuletzt ausgewählte Eingabefeld.
function applyEditorTool(menu, action, textOnly = false) {
    const target = activeEditor;
    if (!target?.field.isConnected || (textOnly && target.type === "formula"))
        return;
    if (menu) element(menu).open = false;
    action(target.field, target.type);
}

function formatList(field) {
    const index = field.selectionStart;
    const start = index ? field.value.lastIndexOf("\n", index - 1) + 1 : 0;
    const end = field.selectionEnd;
    const selected = field.value.slice(start, end);
    field.setRangeText(
        selected
            .split("\n")
            .map((line) => "- " + line)
            .join("\n"),
        start,
        end,
        "end",
    );
    field.dispatchEvent(new Event("input"));
    field.focus();
}

function setupEditorTools() {
    const format = element("formatActions");
    for (const [symbol, label, marker, style] of [
        ["F", "Fett", "**", "font-weight:700"],
        ["K", "Kursiv", "*", "font-style:italic"],
        ["U", "Unterstrichen", "__", "text-decoration:underline"],
    ]) {
        const control = button(
            symbol,
            () =>
                applyEditorTool(
                    null,
                    (field) => replaceSelection(field, marker, marker, "Text"),
                    true,
                ),
            label,
        );
        control.title = label;
        control.style.cssText = style;
        format.append(control);
        formattingControls.push(control);
    }
    const list = button("Liste", () => applyEditorTool(null, formatList, true));
    format.append(list);
    formattingControls.push(list);
    for (const [name, hex] of Object.entries(namedColors)) {
        const control = button(
            "",
            () =>
                applyEditorTool(
                    null,
                    (field) =>
                        replaceSelection(
                            field,
                            "[" + name + "]",
                            "[/" + name + "]",
                            "Text",
                        ),
                    true,
                ),
            "Textfarbe: " + name,
        );
        control.className = "color-button";
        control.title = "Textfarbe: " + name;
        control.style.setProperty("--swatch", hex);
        control.append(document.createElement("span"));
        format.append(control);
        formattingControls.push(control);
    }

    const formulas = element("formulaActions");
    formulas.append(
        button("Neuer Formelblock", () => {
            element("formulaMenu").open = false;
            addBlock("formula");
        }),
    );
    for (const [name, snippet] of snippets) {
        const control = button(name, () =>
            applyEditorTool("formulaMenu", (field, type) => {
                const value =
                    type === "formula" ? snippet : "$" + snippet + "$";
                field.setRangeText(
                    value,
                    field.selectionStart,
                    field.selectionEnd,
                    "end",
                );
                field.dispatchEvent(new Event("input"));
                field.focus();
            }),
        );
        formulas.append(control);
        insertionControls.push(control);
    }
    syncEditorTools();
}

function renderEditor() {
    syncPointsNotice();
    const editor = element("blocks");
    editor.replaceChildren();
    activeEditor = null;
    syncEditorTools();
    let taskNumber = 0;
    sheet.blocks.forEach((block, index) => {
        const article = document.createElement("article");
        const toolbar = document.createElement("div");
        const label = document.createElement("strong");
        toolbar.className = "row block-bar";
        article.className = block.type;
        article.tabIndex = -1;
        article.dataset.hidden = Boolean(block.hidden);
        label.textContent =
            block.type === "task" && !block.hidden
                ? "Aufgabe " + ++taskNumber
                : blockLabels[block.type];
        const controls = document.createElement("div");
        controls.className = "row";
        controls.append(
            button(
                "Entfernen",
                () => {
                    sheet.blocks.splice(index, 1);
                    syncTaskImages();
                    changed();
                    renderEditor();
                    (
                        editor.children[
                            Math.min(index, sheet.blocks.length - 1)
                        ]?.querySelector("button") ||
                        element("blockMenu").querySelector("summary")
                    ).focus();
                },
                "Block entfernen",
            ),
        );
        if (block.type === "task") {
            const visibility = document.createElement("label");
            visibility.className = "visibility";
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.checked = Boolean(block.hidden);
            checkbox.addEventListener("change", () => {
                block.hidden = checkbox.checked;
                changed();
                renderEditor();
                editor.children[index]
                    .querySelector(".visibility input")
                    .focus();
            });
            visibility.append(checkbox, "Ausblenden");
            controls.prepend(visibility);
        }
        toolbar.append(label, controls);
        article.append(toolbar);

        if (block.type === "text" || block.type === "task") {
            const heading = document.createElement("label");
            heading.className = "field";
            heading.textContent = "Überschrift (optional)";
            const input = document.createElement("input");
            input.maxLength = 180;
            input.value = block.heading || "";
            input.addEventListener("input", () => {
                block.heading = input.value;
                changed();
                renderOutline();
            });
            heading.append(input);
            article.append(heading);
        }

        if (["task", "text", "formula"].includes(block.type)) {
            const field = document.createElement("textarea");
            field.rows = block.type === "formula" ? 2 : 3;
            field.maxLength = 20000;
            field.value = block.text;
            field.setAttribute("aria-label", label.textContent);
            field.placeholder =
                block.type === "formula" ? "\\frac{1}{2} + \\sqrt{x}" : "";
            field.addEventListener("input", () => {
                block.text = field.value;
                changed();
                renderOutline();
            });
            field.addEventListener("focus", () => {
                if (activeEditor && activeEditor.field !== field)
                    delete activeEditor.field.dataset.toolbarTarget;
                field.dataset.toolbarTarget = "";
                activeEditor = { field, type: block.type };
                syncEditorTools();
            });
            article.append(field);
        }
        const options = document.createElement("div");
        options.className = "block-options";
        if (block.type === "task") {
            if (template.testMode) {
                const label = document.createElement("label");
                label.className = "field";
                label.textContent = "Punkte";
                const input = document.createElement("input");
                input.type = "number";
                input.min = 0;
                input.max = 999;
                input.step = 0.01;
                input.value = block.points ?? "";
                input.addEventListener("input", () => {
                    block.points = pointValue(input.valueAsNumber);
                    changed();
                });
                label.append(input);
                options.append(label);
            }
        }
        if (block.type === "task" || block.type === "answer") {
            const label = document.createElement("label");
            label.textContent = "Schreibbereich ";
            const style = document.createElement("select");
            style.setAttribute("aria-label", "Art des Schreibbereichs");
            for (const [value, name] of [
                ["lines", "Linien"],
                ["grid", "Karos"],
                ["dots", "Punktiert"],
                ["blank", "Freiraum"],
            ]) {
                style.add(new Option(name, value));
            }
            style.value = block.style || "lines";
            style.addEventListener("change", () => {
                block.style = style.value;
                changed();
            });
            const lines = document.createElement("input");
            lines.type = "number";
            lines.min = 0;
            lines.max = 80;
            lines.value = block.lines;
            lines.setAttribute("aria-label", "Anzahl Zeilen");
            lines.addEventListener("input", () => {
                block.lines = Math.max(
                    0,
                    Math.min(80, Math.trunc(Number(lines.value))),
                );
                changed();
            });
            lines.addEventListener("change", () => {
                lines.value = block.lines;
            });
            const settings = document.createElement("div");
            settings.className = "row writing-options";
            label.append(lines, " Zeilen");
            settings.append(label, style);
            options.append(settings);
        }
        if (block.type === "task") options.append(taskImagesEditor(block));
        if (["task", "answer"].includes(block.type)) article.append(options);
        editor.append(article);
    });
    renderOutline();
}

function syncTemplate() {
    for (const [key, value] of Object.entries(template)) {
        const input = element(key);
        if (!input) continue;
        if (input.type === "checkbox") input.checked = value;
        else input.value = value ?? "";
    }
    refreshFontList();
    element("add").querySelector('[data-add="column"]').hidden =
        template.columns !== 2;
    syncLogo();
}

function syncSheet() {
    element("title").value = sheet.title;
    element("subtitle").value = sheet.subtitle;
    element("instructions").value = sheet.instructions;
    syncFilename();
    renderEditor();
    syncTaskImages();
    schedulePreview();
}

function button(label, action, accessibleName = label) {
    const control = document.createElement("button");
    control.textContent = label;
    control.setAttribute("aria-label", accessibleName);
    control.addEventListener("click", action);
    return control;
}

function changed() {
    editVersion++;
    dirty = true;
    syncPointsNotice();
    schedulePreview();
}

function syncPointsNotice() {
    const notice = element("pointsNotice");
    const count = template.testMode
        ? sheet.blocks.filter(
              (block) =>
                  block.type === "task" && pointValue(block.points) === null,
          ).length
        : 0;
    notice.hidden = count === 0;
    notice.textContent =
        count === 1
            ? "Bei einer Aufgabe fehlt die Punktzahl."
            : count + " Aufgaben haben noch keine Punktzahl.";
}

function replaceSelection(field, before, after = "", fallback = "") {
    const { selectionStart: start, selectionEnd: end } = field;
    const content = field.value.slice(start, end) || fallback;
    field.setRangeText(before + content + after, start, end, "end");
    field.dispatchEvent(new Event("input"));
    field.focus();
    if (fallback)
        field.setSelectionRange(
            start + before.length,
            start + before.length + content.length,
        );
}
