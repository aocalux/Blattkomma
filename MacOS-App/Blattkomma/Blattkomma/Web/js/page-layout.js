"use strict";

const page = { width: 595.276, height: 841.89 };
const pointsPerMillimeter = 72 / 25.4;

function furnitureRows(text, size, family, width) {
    const rows = [];
    for (const paragraph of text.split(/\r?\n/)) {
        let row = "";
        for (let word of paragraph.split(/\s+/)) {
            if (row && glyph(row + " " + word, size, family).width > width) {
                rows.push(row);
                row = "";
            }
            while (word && glyph(word, size, family).width > width) {
                const chars = Array.from(word);
                let count = 1;
                while (
                    count < chars.length &&
                    glyph(chars.slice(0, count + 1).join(""), size, family)
                        .width <= width
                )
                    count++;
                if (row) rows.push(row);
                rows.push(chars.slice(0, count).join(""));
                row = "";
                word = chars.slice(count).join("");
            }
            row += (row ? " " : "") + word;
        }
        rows.push(row);
    }
    while (rows.length && !rows.at(-1)) rows.pop();
    if (rows.length > 6) return [...rows.slice(0, 5), rows[5] + "…"];
    return rows;
}

function sheetFurniture(template, totalWidth) {
    const font = documentFont(template);
    const size = template.fontSize * 0.83;
    const lineHeight = size * 1.24;
    const headerLeading = size + template.headerLineGap * pointsPerMillimeter;
    const footerLeading = size + template.footerLineGap * pointsPerMillimeter;
    const groups = (values) =>
        values
            .map((value, index) => {
                if (!value) return null;
                const occupied = values
                    .map((item, position) => (item ? position : -1))
                    .filter((position) => position >= 0);
                const previous = occupied
                    .filter((position) => position < index)
                    .at(-1);
                const next = occupied.find((position) => position > index);
                const anchor = (index * totalWidth) / 2;
                const maxWidth =
                    index === 1
                        ? 2 *
                          Math.min(
                              anchor -
                                  (previous === 0 ? totalWidth / 3 + 5 : 0),
                              (next === 2
                                  ? (totalWidth * 2) / 3 - 5
                                  : totalWidth) - anchor,
                          )
                        : next === undefined && previous === undefined
                          ? totalWidth
                          : next === 1 || previous === 1
                            ? totalWidth / 3 - 5
                            : totalWidth / 2 - 5;
                return {
                    x: anchor,
                    align: ["left", "center", "right"][index],
                    width: maxWidth,
                    lines: furnitureRows(value, size, font, maxWidth),
                };
            })
            .filter(Boolean);
    const fields = [
        ["nameLine", "Name"],
        ["classLine", "Klasse"],
        ["dateLine", "Datum"],
        ["subjectLine", "Fach"],
    ]
        .filter(([key]) => template[key])
        .map(([, label]) => label);
    const header = groups([
        template.headerText,
        template.headerCenter,
        template.headerRight,
    ]);
    const numberOnOwnRow =
        template.pageNumbers && Boolean(template.footerRight.trim());
    const footer = groups([
        template.footerText,
        template.footerCenter,
        template.footerRight || (template.pageNumbers ? " " : ""),
    ]);
    const logoHeight = logoImage
        ? Math.min(37, (92 * logoImage.height) / logoImage.width)
        : 0;
    const logoWidth = logoImage
        ? (logoHeight * logoImage.width) / logoImage.height
        : 0;
    const headerHeight =
        Math.max(0, ...header.map((part) => part.lines.length)) * headerLeading;
    const footerRows = Math.max(
        template.pageNumbers ? 1 : 0,
        ...footer.map((part) => part.lines.length),
    );
    const footerHeight = (footerRows + Number(numberOnOwnRow)) * footerLeading;
    return {
        font,
        size,
        lineHeight,
        fields,
        header,
        footer,
        logoHeight,
        logoWidth,
        headerHeight,
        footerHeight,
        footerRows,
        headerLeading,
        footerLeading,
        numberOnOwnRow,
        image: logoImage,
    };
}

function inlineParts(text, useMath) {
    const tokens = [];
    const openings = [];
    const pattern =
        /\\([*$_[\]])|\$(?:\\.|[^$\\\n])+\$|\*+|__|\[(\/?)([a-zäöü]+)\]/giu;
    let end = 0;
    function textToken(value) {
        if (value) tokens.push({ value });
    }
    function delimiter(value, key, closing) {
        const token = { value, key };
        if (closing && openings.at(-1)?.key === key) {
            openings.pop().direction = 1;
            token.direction = -1;
        } else if (!closing) {
            openings.push(token);
        }
        tokens.push(token);
    }
    for (const match of text.matchAll(pattern)) {
        const [value, escaped, slash, name] = match;
        textToken(text.slice(end, match.index));
        end = match.index + value.length;
        const colorName = name?.toLowerCase();
        if (escaped) {
            textToken(escaped);
        } else if (colorName && Object.hasOwn(namedColors, colorName)) {
            delimiter(value, colorName, Boolean(slash));
        } else if (!useMath) {
            textToken(value);
        } else if (value.startsWith("$")) {
            tokens.push({ value: value.slice(1, -1), formula: true });
        } else if (value === "__") {
            delimiter(value, value, openings.at(-1)?.key === value);
        } else if (value.startsWith("*")) {
            let remaining = value.length;
            while (remaining) {
                const previous = openings.at(-1)?.key;
                // A run of three stars can close two nested styles, in either order.
                const marker =
                    remaining >= 3 && previous === "*"
                        ? "*"
                        : remaining >= 2
                          ? "**"
                          : "*";
                delimiter(marker, marker, previous === marker);
                remaining -= marker.length;
            }
        } else {
            textToken(value);
        }
    }
    textToken(text.slice(end));

    const parts = [];
    const styles = [{ bold: false, italic: false, underline: false, ink: "" }];
    for (const token of tokens) {
        if (token.direction === 1) {
            const current = { ...styles.at(-1) };
            const property = { "**": "bold", "*": "italic", __: "underline" }[
                token.key
            ];
            if (property) current[property] = true;
            else current.ink = namedColors[token.key];
            styles.push(current);
        } else if (token.direction === -1) {
            styles.pop();
        } else {
            parts.push({
                ...styles.at(-1),
                value: token.value,
                formula: Boolean(token.formula),
            });
        }
    }
    return parts;
}

function layoutSheet() {
    const size = template.fontSize;
    const margin = template.margin * pointsPerMillimeter;
    const fullWidth = page.width - margin * 2;
    const furniture = sheetFurniture(template, fullWidth);
    const mm = (value) => value * pointsPerMillimeter;
    const columnGap = mm(template.columnGap);
    const columnWidth =
        (fullWidth - columnGap * (template.columns - 1)) / template.columns;
    const headerStart = Number.isFinite(template.headerEdge)
        ? mm(template.headerEdge)
        : margin;
    const headerTextTop =
        headerStart +
        (furniture.logoHeight
            ? furniture.logoHeight + mm(template.logoGap)
            : 0);
    const fieldTop =
        headerTextTop +
        furniture.headerHeight +
        (furniture.fields.length ? mm(template.fieldPadding) : 0);
    const headerEnd =
        fieldTop + (furniture.fields.length ? furniture.lineHeight : 0);
    const headerRuleY = headerEnd + mm(template.headerRuleGap);
    const hasHeader =
        furniture.logoHeight ||
        furniture.headerHeight ||
        furniture.fields.length ||
        template.headerRule;
    const top = hasHeader
        ? (template.headerRule ? headerRuleY : headerEnd) +
          mm(template.headerAfter)
        : margin;
    const footerEdge = Number.isFinite(template.footerEdge)
        ? mm(template.footerEdge)
        : margin + mm(template.footerAfter);
    const footerTop = page.height - footerEdge - furniture.footerHeight;
    const footerRuleY = footerTop - mm(template.footerRuleGap);
    const hasFooter = furniture.footerHeight || template.footerRule;
    const bottom = hasFooter
        ? (template.footerRule ? footerRuleY : footerTop) -
          mm(template.footerBefore)
        : page.height - margin;
    const pages = [[]];
    const issues = new Set();
    let y = top;
    let column = 0;
    let columnTop = top;
    let width = fullWidth;
    let xStart = margin;
    let taskNumber = 0;
    let blockNumber = 0;
    let inColumns = false;
    let usedBottom = top;
    let totalPoints = 0;

    function newPage() {
        pages.push([]);
        y = columnTop = usedBottom = top;
        column = 0;
        xStart = margin;
    }

    function nextColumn() {
        usedBottom = Math.max(usedBottom, y);
        if (!inColumns || column + 1 >= template.columns) {
            newPage();
            return;
        }
        column++;
        xStart = margin + column * (columnWidth + columnGap);
        y = columnTop;
    }

    function space(height) {
        if (y + height > bottom && y > columnTop) nextColumn();
    }

    function place(
        box,
        { center = false, color = "#252126", gap = 3, indent = 0 } = {},
    ) {
        const ratio = Math.min(
            1,
            (width - indent) / Math.max(1, box.width),
            (bottom - top - gap) / Math.max(1, box.above + box.below),
        );
        const height = (box.above + box.below) * ratio;
        space(height + gap);
        const x =
            xStart +
            indent +
            (center ? (width - indent - box.width * ratio) / 2 : 0);
        const baseline = y + box.above * ratio;
        pages.at(-1).push((context) => {
            context.save();
            context.translate(x, baseline);
            context.scale(ratio, ratio);
            context.fillStyle = context.strokeStyle = color;
            box.draw(context, 0, 0);
            context.restore();
        });
        y += height + gap;
    }

    function formula(source, display) {
        try {
            return math(source, display ? size * 1.27 : size * 1.04);
        } catch (error) {
            issues.add("Block " + blockNumber + ": " + error.message);
            return glyph(source, size, "monospace");
        }
    }

    function paragraph(
        text,
        fontSize = size,
        style = "",
        useMath = false,
        color = "#252126",
        center = false,
        lineGap = mm(template.textLineGap),
        parts = inlineParts(text, useMath),
        indent = 0,
    ) {
        const makeText = (value) =>
            glyph(value, fontSize, furniture.font, style);
        let row = [];
        let used = 0;
        function flush() {
            while (row.at(-1)?.whitespace) row.pop();
            place(row.length ? horizontal(row) : makeText(""), {
                gap: lineGap,
                color,
                center,
                indent,
            });
            row = [];
            used = 0;
        }
        function append(box) {
            if (row.length && used + box.width > width - indent) flush();
            if (box.whitespace && !row.length) return;
            row.push(box);
            used += box.width;
        }
        function tint(box, ink) {
            if (!ink) return box;
            return {
                ...box,
                draw(context, x, y) {
                    context.save();
                    context.fillStyle = context.strokeStyle = ink;
                    box.draw(context, x, y);
                    context.restore();
                },
            };
        }
        function appendText(part) {
            const fontStyle =
                [part.italic ? "italic" : "", part.bold ? "bold" : ""]
                    .filter(Boolean)
                    .join(" ") || style;
            const formatted = (value) => {
                const box = glyph(value, fontSize, furniture.font, fontStyle);
                return tint(
                    part.underline
                        ? accentBox("underline", box, fontSize)
                        : box,
                    part.ink,
                );
            };
            for (const word of part.value.match(/\S+|\s+/gu) || []) {
                const whitespace = /^\s/u.test(word);
                const box = formatted(whitespace ? " " : word);
                box.whitespace = whitespace;
                if (!whitespace && box.width > width - indent) {
                    for (const char of word) append(formatted(char));
                } else append(box);
            }
        }

        for (const part of parts) {
            if (part.formula)
                append(tint(formula(part.value, false), part.ink));
            else appendText(part);
        }

        flush();
    }

    function richText(text) {
        const sections = text.split(/(?<!\\)(\$\$[\s\S]*?(?<!\\)\$\$)/u);
        sections.forEach((part, index) => {
            if (index % 2) {
                place(formula(part.slice(2, -2).trim(), true), {
                    center: true,
                    gap: size * 0.6,
                });
            } else {
                const trimmed = part
                    .replace(index ? /^\n/ : /$^/, "")
                    .replace(index < sections.length - 1 ? /\n$/ : /$^/, "");
                if (!trimmed) return;
                const listMarker =
                    /^([^\S\r\n]*)([-+*•]|\d+\.|[A-Za-z]\))[^\S\r\n]+/;
                const lineIndents = [];
                const levels = [0];
                const normalizedLines = trimmed.split(/\r?\n/).map((line) => {
                    const marker = line.match(listMarker);
                    if (!marker) {
                        if (line.trim()) levels.length = 1;
                        lineIndents.push(0);
                        return line;
                    }
                    const spaces = marker[1].replaceAll("\t", "    ").length;
                    while (levels.at(-1) > spaces) levels.pop();
                    if (levels.at(-1) < spaces) levels.push(spaces);
                    lineIndents.push(
                        Math.min(mm(5 * levels.length), width / 2),
                    );
                    const label = /^[-+*•]$/.test(marker[2]) ? "•" : marker[2];
                    return label + "  " + line.slice(marker[0].length);
                });
                const rows = [[]];
                const formatted = inlineParts(normalizedLines.join("\n"), true);
                for (const item of formatted) {
                    if (item.formula) {
                        rows.at(-1).push(item);
                        continue;
                    }
                    item.value.split(/\r?\n/).forEach((value, row) => {
                        if (row) rows.push([]);
                        if (value) rows.at(-1).push({ ...item, value });
                    });
                }
                for (const [lineIndex, row] of rows.entries()) {
                    paragraph(
                        "",
                        size,
                        "",
                        true,
                        "#252126",
                        false,
                        mm(template.textLineGap),
                        row,
                        lineIndents[lineIndex],
                    );
                }
            }
        });
    }

    function writingArea(count, style) {
        const step =
            (style === "grid" || style === "dots" ? 5 : 7) *
            pointsPerMillimeter;
        for (let index = 0; index < count; index++) {
            space(step);
            const rowTop = y;
            const start = xStart;
            pages.at(-1).push((context) => {
                context.strokeStyle = "#b8adb5";
                if (style === "lines")
                    line(
                        context,
                        start,
                        rowTop + step,
                        start + width,
                        rowTop + step,
                        0.46,
                    );
                if (style === "dots") {
                    context.fillStyle = "#807780";
                    for (
                        let x = start + step / 2;
                        x < start + width;
                        x += step
                    ) {
                        context.beginPath();
                        context.arc(x, rowTop + step / 2, 0.65, 0, Math.PI * 2);
                        context.fill();
                    }
                }
                if (style === "grid") {
                    const columns = Math.floor(width / step);
                    const right = start + columns * step;
                    line(context, start, rowTop, right, rowTop, 0.45);
                    line(
                        context,
                        start,
                        rowTop + step,
                        right,
                        rowTop + step,
                        0.45,
                    );
                    for (let col = 0; col <= columns; col++) {
                        const x = start + col * step;
                        line(context, x, rowTop, x, rowTop + step, 0.45);
                    }
                }
            });
            y += step;
        }
    }

    const hasTitle = sheet.title.trim() || sheet.subtitle.trim();
    if (hasTitle) {
        y += template.titleBefore * pointsPerMillimeter;
        if (sheet.title.trim())
            paragraph(
                sheet.title.trim(),
                size * 1.9,
                "bold",
                false,
                "#252126",
                template.titleAlign === "center",
            );
        if (sheet.subtitle.trim()) {
            if (sheet.title.trim()) y += mm(template.subtitleGap);
            paragraph(
                sheet.subtitle.trim(),
                size,
                "",
                false,
                "#252126",
                template.titleAlign === "center",
            );
        }
        y += template.titleAfter * pointsPerMillimeter;
    }
    if (sheet.instructions.trim()) {
        y += template.notesBefore * pointsPerMillimeter;
        for (const text of sheet.instructions.split(/\r?\n/))
            paragraph(text, size * 0.85, "", true, "#5e5960");
        y += template.notesAfter * pointsPerMillimeter;
    }

    if (y + size * 3 > bottom) newPage();
    columnTop = y;
    width = columnWidth;
    inColumns = true;

    for (const block of sheet.blocks) {
        blockNumber++;
        if (block.type === "task" && block.hidden) continue;
        if (block.type === "page") {
            newPage();
            continue;
        }
        if (block.type === "column") {
            if (template.columns === 2) nextColumn();
            continue;
        }
        if (block.type === "task") taskNumber++;
        const title = taskHeading(block, taskNumber);
        const points =
            block.type === "task" && template.testMode
                ? pointValue(block.points)
                : null;
        if (points !== null) totalPoints += points;
        const pointsLabel = taskPointsLabel(points);
        const heading = [title, pointsLabel].filter(Boolean).join(" ");
        if (heading) {
            const gap =
                block.type === "task"
                    ? mm(template.taskHeadingGap)
                    : size * 0.312;
            space(size * 2.5 + gap);
            paragraph(heading, size * 1.12, "bold", false, template.color);
            y += gap;
        }
        if (block.type === "formula" && block.text.trim()) {
            // A standalone box also accepts a multi-line aligned environment.
            place(formula(block.text.trim(), true), {
                center: true,
                gap: size * 0.55,
            });
        } else if (block.type !== "formula" && block.text.trim()) {
            richText(block.text);
        }
        for (const asset of block.images || []) {
            const loaded = taskImageCache.get(asset.data)?.image;
            if (!loaded) continue;
            const ratio =
                (Math.min(
                    width / loaded.width,
                    (bottom - top - size) / loaded.height,
                ) *
                    (asset.scale ?? 100)) /
                100;
            const imageWidth = loaded.width * ratio;
            const imageHeight = loaded.height * ratio;
            y += mm(template.imageGap);
            space(imageHeight);
            const alignment = { left: 0, center: 0.5, right: 1 }[
                asset.align || "center"
            ];
            const x = xStart + (width - imageWidth) * alignment;
            const imageY = y;
            pages
                .at(-1)
                .push((context) =>
                    context.drawImage(
                        loaded,
                        x,
                        imageY,
                        imageWidth,
                        imageHeight,
                    ),
                );
            y += imageHeight;
        }
        if (block.lines) {
            y += mm(template.writingGap);
            writingArea(block.lines, block.style || "lines");
        }
        y += mm(template.blockGap);
    }

    const scoreFields = activeScoreFields(totalPoints);
    const scoreY = bottom - furniture.lineHeight;
    if (
        scoreFields.length &&
        Math.max(usedBottom, y) + mm(template.scoreGap) > scoreY
    )
        newPage();

    return {
        pages,
        issues: [...issues],
        margin,
        furniture,
        appearance: { ...template },
        headerStart,
        headerTextTop,
        fieldTop,
        headerRuleY,
        footerTop,
        footerRuleY,
        scoreFields,
        scoreY,
    };
}

function pageCanvas(layout, index, resolution, owner = document) {
    const canvas = owner.createElement("canvas");
    canvas.width = Math.round(page.width * resolution);
    canvas.height = Math.round(page.height * resolution);
    const context = canvas.getContext("2d", { alpha: false });
    context.scale(canvas.width / page.width, canvas.height / page.height);
    context.fillStyle = "#fff";
    context.fillRect(0, 0, page.width, page.height);
    const { margin, appearance, furniture } = layout;
    const { font, size, fields, header, footer, logoHeight, logoWidth, image } =
        furniture;
    const width = page.width - margin * 2;
    context.fillStyle = appearance.color;
    context.font = size + "px " + font;

    function drawGroups(parts, top, leading) {
        for (const part of parts) {
            context.textAlign = part.align;
            part.lines.forEach((value, row) => {
                if (value)
                    context.fillText(
                        value,
                        margin + part.x,
                        top + size + row * leading,
                        part.width,
                    );
            });
        }
        context.textAlign = "left";
    }

    if (image) {
        const factor = { left: 0, center: 0.5, right: 1 }[
            appearance.logoPosition
        ];
        context.drawImage(
            image,
            margin + (width - logoWidth) * factor,
            layout.headerStart,
            logoWidth,
            logoHeight,
        );
    }

    function drawFields(items, baseline) {
        const fieldWidth = width / items.length;
        context.fillStyle = context.strokeStyle = "#454047";
        items.forEach(([label, value], position) => {
            const start = margin + position * fieldWidth;
            const text = label + ":";
            context.fillText(
                value ? text + " " + value : text,
                start,
                baseline,
            );
            if (!value) {
                const lineStart = start + glyph(text, size, font).width + 4;
                const end =
                    position === items.length - 1
                        ? margin + width
                        : start + fieldWidth - 8;
                if (lineStart < end)
                    line(
                        context,
                        lineStart,
                        baseline + 1,
                        end,
                        baseline + 1,
                        0.6,
                    );
            }
        });
    }

    drawGroups(header, layout.headerTextTop, furniture.headerLeading);
    if (fields.length)
        drawFields(
            fields.map((label) => [label, ""]),
            layout.fieldTop + size,
        );
    if (appearance.headerRule) {
        context.strokeStyle = appearance.color;
        line(
            context,
            margin,
            layout.headerRuleY,
            margin + width,
            layout.headerRuleY,
            0.65,
        );
    }

    context.fillStyle = appearance.color;
    if (appearance.footerRule) {
        context.strokeStyle = appearance.color;
        line(
            context,
            margin,
            layout.footerRuleY,
            margin + width,
            layout.footerRuleY,
            0.65,
        );
    }
    drawGroups(footer, layout.footerTop, furniture.footerLeading);
    if (appearance.pageNumbers) {
        context.textAlign = "right";
        const label = appearance.pageFormat
            .replaceAll("{seite}", String(index + 1))
            .replaceAll("{gesamt}", String(layout.pages.length));
        const baseline =
            layout.footerTop +
            size +
            (furniture.numberOnOwnRow
                ? furniture.footerRows * furniture.footerLeading
                : 0);
        context.fillText(
            label,
            margin + width,
            baseline,
            furniture.numberOnOwnRow ? width : width / 3 - 5,
        );
        context.textAlign = "left";
    }

    layout.pages[index].forEach((draw) => draw(context));
    if (layout.scoreFields.length && index === layout.pages.length - 1) {
        context.font = size + "px " + font;
        drawFields(layout.scoreFields, layout.scoreY + size);
    }
    return canvas;
}
