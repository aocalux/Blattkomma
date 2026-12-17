"use strict";

const element = (id) => document.getElementById(id);
const defaultTemplate = {
    headerText: "",
    headerCenter: "",
    headerRight: "",
    footerText: "",
    footerCenter: "",
    footerRight: "",
    color: "#962859",
    font: "sans-serif",
    fontSize: 12,
    margin: 18,
    nameLine: false,
    classLine: false,
    dateLine: false,
    subjectLine: false,
    pageNumbers: true,
    columns: 1,
    notesBefore: 3,
    notesAfter: 6,
    logo: "",
    logoPosition: "right",
    titleAlign: "left",
    titleBefore: 0,
    titleAfter: 4,
    fieldPadding: 1,
    headerRule: false,
    footerRule: false,
    pageFormat: "{seite} / {gesamt}",
    fontName: "",
    taskFormat: "Aufgabe {nummer}",
    testMode: false,
    scoreAchieved: true,
    scoreTotal: true,
    scoreGrade: true,
    scoreGap: 4,
    pointsFormat: "({punkte} {einheit})",
    headerEdge: null,
    footerEdge: null,
};

const spacingDefaults = {
    columnGap: 7,
    logoGap: 2,
    headerRuleGap: 2,
    headerAfter: 3,
    subtitleGap: 0,
    taskHeadingGap: 2,
    blockGap: 3.5,
    imageGap: 2,
    writingGap: 1,
    footerBefore: 3,
    footerRuleGap: 2,
    footerAfter: 0,
    headerLineGap: 1,
    footerLineGap: 1,
    textLineGap: 1,
};

Object.assign(defaultTemplate, spacingDefaults);
const blockLabels = {
    task: "Aufgabe",
    text: "Text",
    formula: "Formel",
    answer: "Schreibbereich",
    page: "Seitenumbruch",
    column: "Spaltenumbruch",
};

const snippets = [
    ["Bruch", "\\frac{a}{b}"],
    ["Wurzel", "\\sqrt[n]{x}"],
    ["Potenz", "x^{2}"],
    ["Integral", "\\int_{a}^{b} f(x)\\,dx"],
    ["Summe", "\\sum_{k=1}^{n} k"],
    ["Grenzwert", "\\lim_{x\\to0} f(x)"],
    ["Matrix", "\\begin{pmatrix}a & b \\\\ c & d\\end{pmatrix}"],
    [
        "Fallunterscheidung",
        "\\begin{cases}x & x\\ge 0 \\\\ -x & x<0\\end{cases}",
    ],
    ["Lücke", "\\luecke"],
    ["Vektor", "\\vec{v}"],
    ["Menge", "\\left\\{x\\in\\mathbb{R}\\mid x>0\\right\\}"],
];

const utf8 = new TextEncoder();
const readUtf8 = new TextDecoder("utf-8", { fatal: true });
let template = { ...defaultTemplate };
const untitledFilename = "Untitled Worksheet.md";

function newSheet() {
    return {
        title: "",
        subtitle: "",
        instructions: "",
        filename: untitledFilename,
        blocks: [{ type: "task", text: "", lines: 0 }],
    };
}

let sheet = newSheet();
let dirty = false;
let editVersion = 0;

function cleanTemplate(source = {}) {
    const clean = { ...defaultTemplate };

    for (const key of [
        "headerText",
        "headerCenter",
        "headerRight",
        "footerText",
        "footerCenter",
        "footerRight",
    ]) {
        if (typeof source[key] === "string")
            clean[key] = source[key].slice(0, 300);
    }

    if (/^#[0-9a-f]{6}$/i.test(source.color)) clean.color = source.color;
    if (["sans-serif", "serif"].includes(source.font)) clean.font = source.font;

    for (const [key, min, max] of [
        ["fontSize", 9, 18],
        ["margin", 12, 30],
        ["notesBefore", 0, 30],
        ["notesAfter", 0, 30],
        ["titleBefore", 0, 30],
        ["titleAfter", 0, 30],
        ["fieldPadding", 0, 30],
    ]) {
        if (Number.isFinite(source[key]))
            clean[key] = Math.min(max, Math.max(min, source[key]));
    }

    for (const key of [
        "nameLine",
        "classLine",
        "dateLine",
        "subjectLine",
        "pageNumbers",
        "headerRule",
        "footerRule",
    ]) {
        if (typeof source[key] === "boolean") clean[key] = source[key];
    }

    if (!Object.hasOwn(source, "dateLine") && source.nameLine === true)
        clean.dateLine = true;
    for (const key of [...Object.keys(spacingDefaults), "scoreGap"]) {
        if (Number.isFinite(source[key]))
            clean[key] = Math.min(
                { headerLineGap: 6, footerLineGap: 6, textLineGap: 10 }[key] ??
                    30,
                Math.max(0, source[key]),
            );
    }

    for (const key of [
        "testMode",
        "scoreAchieved",
        "scoreTotal",
        "scoreGrade",
    ]) {
        if (typeof source[key] === "boolean") clean[key] = source[key];
    }

    for (const key of ["fontName", "taskFormat", "pointsFormat"]) {
        if (typeof source[key] === "string")
            clean[key] = source[key]
                .replace(/[\r\n\u0000-\u001f]/g, "")
                .slice(0, 100);
    }

    for (const key of ["headerEdge", "footerEdge"]) {
        if (Number.isFinite(source[key]))
            clean[key] = Math.min(80, Math.max(0, source[key]));
    }

    if (
        !Object.hasOwn(source, "headerEdge") &&
        Number.isFinite(source.headerBefore) &&
        source.headerBefore > 0
    ) {
        clean.headerEdge = Math.min(80, clean.margin + source.headerBefore);
    }
    
    if (source.titleAlign === "center") clean.titleAlign = "center";
    if (typeof source.pageFormat === "string")
        clean.pageFormat = source.pageFormat.slice(0, 100);
    if (Number(source.columns) === 2) clean.columns = 2;
    if (["left", "center", "right"].includes(source.logoPosition))
        clean.logoPosition = source.logoPosition;
    if (
        typeof source.logo === "string" &&
        source.logo.length <= 28000 &&
        /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(
            source.logo,
        )
    )
        clean.logo = source.logo;
    return clean;
}

const namedColors = {
    rot: "#b51d2d",
    orange: "#b44a09",
    gelb: "#806300",
    grün: "#176748",
    blau: "#124eab",
    lila: "#6829a5",
    pink: "#a41665",
    grau: "#5e5960",
    schwarz: "#19171a",
};

function taskHeading(block, number, appearance = template) {
    const prefix =
        block.type === "task"
            ? appearance.taskFormat
                  .replaceAll("{nummer}", String(number))
                  .trim()
            : "";
    return [prefix, block.heading].filter(Boolean).join(": ");
}

function pointValue(value) {
    return typeof value === "number" &&
        Number.isFinite(value) &&
        value >= 0 &&
        value <= 999
        ? value
        : null;
}

function pointText(value) {
    return new Intl.NumberFormat("de-DE", {
        maximumFractionDigits: 2,
        useGrouping: false,
    }).format(value);
}

function taskPointsLabel(points, appearance = template) {
    return points === null
        ? ""
        : appearance.pointsFormat
              .replaceAll("{punkte}", pointText(points))
              .replaceAll("{einheit}", points === 1 ? "Punkt" : "Punkte")
              .trim();
}

function activeScoreFields(total, appearance = template) {
    if (!appearance.testMode) return [];
    return [
        appearance.scoreAchieved && ["Erreichte Punkte", ""],
        appearance.scoreTotal && ["Gesamtpunkte", pointText(total)],
        appearance.scoreGrade && ["Note", ""],
    ].filter(Boolean);
}

function cleanTaskImages(images) {
    if (!Array.isArray(images)) return [];
    return images
        .slice(0, taskImageLimit)
        .filter(
            (image) =>
                image &&
                typeof image.data === "string" &&
                image.data.length <= 1800000 &&
                /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(
                    image.data,
                ),
        )
        .map((image) => ({
            data: image.data,
            name:
                typeof image.name === "string"
                    ? image.name.slice(0, 100)
                    : "Bild",
            scale: Number.isFinite(image.scale)
                ? Math.min(100, Math.max(5, image.scale))
                : 100,
            align: ["left", "center", "right"].includes(image.align)
                ? image.align
                : "center",
        }));
}
