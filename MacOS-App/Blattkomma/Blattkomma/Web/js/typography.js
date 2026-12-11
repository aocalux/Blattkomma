"use strict";

const measure = document.createElement("canvas").getContext("2d");
function documentFont(settings) {
    return settings.fontName.trim()
        ? JSON.stringify(settings.fontName.trim()) + ", " + settings.font
        : settings.font;
}

const commonFonts = {
    "sans-serif": [
        "Arial",
        "Aptos",
        "Avenir",
        "Calibri",
        "DejaVu Sans",
        "Helvetica",
        "Inter",
        "Liberation Sans",
        "Menlo",
        "Roboto",
        "Segoe UI",
        "Verdana",
    ],
    serif: [
        "Baskerville",
        "Cambria",
        "DejaVu Serif",
        "Georgia",
        "Liberation Serif",
        "Palatino",
        "Times New Roman",
    ],
};

let localFontNames = [];

function refreshFontList() {
    const suggestions = commonFonts[template.font].filter((name) => {
        const sample = "MMMMmWWlliiii12345";
        return ["monospace", "serif", "sans-serif"].some((fallback) => {
            measure.font = "30px " + fallback;
            const baseline = measure.measureText(sample).width;
            measure.font = "30px " + JSON.stringify(name) + ", " + fallback;
            return measure.measureText(sample).width !== baseline;
        });
    });
    const names = [...new Set([...suggestions, ...localFontNames])].sort(
        (a, b) => a.localeCompare(b, "de"),
    );
    const list = element("localFonts");
    list.replaceChildren(...names.map((name) => new Option(name, name)));
}
