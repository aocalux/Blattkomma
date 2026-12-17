"use strict";

const mathSymbols = {
    alpha: "α",
    beta: "β",
    gamma: "γ",
    delta: "δ",
    epsilon: "ε",
    varepsilon: "ϵ",
    zeta: "ζ",
    eta: "η",
    theta: "θ",
    vartheta: "ϑ",
    iota: "ι",
    kappa: "κ",
    lambda: "λ",
    mu: "μ",
    nu: "ν",
    xi: "ξ",
    pi: "π",
    varpi: "ϖ",
    rho: "ρ",
    sigma: "σ",
    tau: "τ",
    upsilon: "υ",
    phi: "φ",
    varphi: "ϕ",
    chi: "χ",
    psi: "ψ",
    omega: "ω",
    Gamma: "Γ",
    Delta: "Δ",
    Theta: "Θ",
    Lambda: "Λ",
    Xi: "Ξ",
    Pi: "Π",
    Sigma: "Σ",
    Upsilon: "Υ",
    Phi: "Φ",
    Psi: "Ψ",
    Omega: "Ω",
    times: "×",
    cdot: "·",
    div: "÷",
    pm: "±",
    mp: "∓",
    ast: "∗",
    circ: "∘",
    bullet: "•",
    star: "⋆",
    le: "≤",
    leq: "≤",
    ge: "≥",
    geq: "≥",
    lt: "<",
    gt: ">",
    ne: "≠",
    neq: "≠",
    approx: "≈",
    equiv: "≡",
    sim: "∼",
    simeq: "≃",
    cong: "≅",
    propto: "∝",
    ll: "≪",
    gg: "≫",
    in: "∈",
    notin: "∉",
    ni: "∋",
    subset: "⊂",
    subseteq: "⊆",
    supset: "⊃",
    supseteq: "⊇",
    cup: "∪",
    cap: "∩",
    setminus: "∖",
    emptyset: "∅",
    varnothing: "∅",
    infty: "∞",
    forall: "∀",
    exists: "∃",
    nexists: "∄",
    neg: "¬",
    land: "∧",
    lor: "∨",
    wedge: "∧",
    vee: "∨",
    to: "→",
    rightarrow: "→",
    leftarrow: "←",
    leftrightarrow: "↔",
    Rightarrow: "⇒",
    Leftarrow: "⇐",
    Leftrightarrow: "⇔",
    implies: "⇒",
    iff: "⇔",
    mapsto: "↦",
    longrightarrow: "⟶",
    uparrow: "↑",
    downarrow: "↓",
    leftrightarrows: "⇆",
    partial: "∂",
    nabla: "∇",
    ell: "ℓ",
    hbar: "ℏ",
    Re: "ℜ",
    Im: "ℑ",
    angle: "∠",
    triangle: "△",
    perp: "⊥",
    parallel: "∥",
    mid: "∣",
    lvert: "|",
    rvert: "|",
    vert: "|",
    Vert: "‖",
    lVert: "‖",
    rVert: "‖",
    langle: "⟨",
    rangle: "⟩",
    lceil: "⌈",
    rceil: "⌉",
    lfloor: "⌊",
    rfloor: "⌋",
    ldots: "…",
    dots: "…",
    cdots: "⋯",
    vdots: "⋮",
    ddots: "⋱",
    prime: "′",
    degree: "°",
    aleph: "ℵ",
    sum: "∑",
    prod: "∏",
    coprod: "∐",
    int: "∫",
    iint: "∬",
    iiint: "∭",
    oint: "∮",
    bigcup: "⋃",
    bigcap: "⋂",
    oplus: "⊕",
    otimes: "⊗",
    therefore: "∴",
    because: "∵",
};
const mathOperators = new Set(
    "sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh log ln exp lim limsup liminf max min sup inf det gcd mod ker dim arg Pr".split(
        " ",
    ),
);
const largeOperators = new Set(
    "sum prod coprod int iint iiint oint bigcup bigcap".split(" "),
);
const limitOperators = new Set(
    "sum prod coprod bigcup bigcap lim limsup liminf max min sup inf".split(
        " ",
    ),
);
const relationSymbols = new Set(
    "= < > ≤ ≥ ≠ ≈ ≡ ∼ ≃ ≅ ∝ ≪ ≫ ∈ ∉ ∋ ⊂ ⊆ ⊃ ⊇ → ← ↔ ⇒ ⇐ ⇔ ↦ ⟶ ↑ ↓ ⊥ ∥ ∣ ≔".split(
        " ",
    ),
);
const binarySymbols = new Set("+ − ± ∓ × · ÷ ∗ ∘ ∪ ∩ ∖ ∧ ∨ ⊕ ⊗ *".split(" "));

function mathClass(symbol) {
    if (relationSymbols.has(symbol)) return "relation";
    if (binarySymbols.has(symbol)) return "binary";
    if (",;:".includes(symbol)) return "punctuation";
    if ("([{⟨⌊⌈".includes(symbol)) return "open";
    if (")]}⟩⌋⌉".includes(symbol)) return "close";
    return "ordinary";
}

function mathHorizontal(boxes, size) {
    const output = [];
    let previous = "";
    boxes.forEach((box, index) => {
        let kind = box.mathClass || "ordinary";
        const nextBox = boxes[index + 1];
        const next = nextBox?.mathClass;
        if (box.symbol === "," && boxes[index - 1]?.digit && nextBox?.digit)
            kind = "ordinary";
        if (
            kind === "binary" &&
            (!previous ||
                ["open", "binary", "relation", "punctuation"].includes(
                    previous,
                ) ||
                index === boxes.length - 1 ||
                ["close", "relation", "punctuation"].includes(next))
        )
            kind = "ordinary";
        let gap = 0;
        if (
            previous &&
            previous !== "space" &&
            kind !== "space" &&
            previous !== "open" &&
            kind !== "close" &&
            kind !== "punctuation"
        ) {
            if (previous === "relation" || kind === "relation") gap = 0.27;
            else if (previous === "binary" || kind === "binary") gap = 0.21;
            else if (
                previous === "punctuation" ||
                ((previous === "operator" || kind === "operator") &&
                    kind !== "open")
            )
                gap = 0.16;
        }
        if (gap) output.push(group([], size * gap));
        output.push(box);
        previous = kind;
    });
    return horizontal(output);
}

function glyph(value, size, family = "serif", style = "") {
    const font = (style ? style + " " : "") + size + "px " + family;
    measure.font = font;
    const metrics = measure.measureText(value);
    return {
        width: metrics.width,
        above: Math.max(size * 0.76, metrics.actualBoundingBoxAscent || 0),
        below: Math.max(size * 0.23, metrics.actualBoundingBoxDescent || 0),
        draw(context, x, y) {
            context.font = font;
            context.fillText(value, x, y);
        },
    };
}

function group(positions, width, extra = () => {}) {
    return {
        width,
        above: Math.max(0, ...positions.map((item) => item.box.above - item.y)),
        below: Math.max(0, ...positions.map((item) => item.box.below + item.y)),
        draw(context, x, y) {
            for (const item of positions)
                item.box.draw(context, x + item.x, y + item.y);
            extra(context, x, y);
        },
    };
}

function horizontal(boxes) {
    let width = 0;
    const positions = boxes.map((box) => {
        const item = { box, x: width, y: 0 };
        width += box.width;
        return item;
    });
    return group(positions, width);
}

function line(context, fromX, fromY, toX, toY, weight = 0.8) {
    context.beginPath();
    context.lineWidth = weight;
    context.moveTo(fromX, fromY);
    context.lineTo(toX, toY);
    context.stroke();
}

function fraction(top, bottom, size, bar = true) {
    const width = Math.max(top.width, bottom.width) + size * 0.34;
    const axis = -size * 0.24;
    const gap = size * 0.16;
    return group(
        [
            { box: top, x: (width - top.width) / 2, y: axis - gap - top.below },
            {
                box: bottom,
                x: (width - bottom.width) / 2,
                y: axis + gap + bottom.above,
            },
        ],
        width,
        (context, x, y) => {
            if (bar) line(context, x, y + axis, x + width, y + axis);
        },
    );
}

function scripts(base, upper, lower, size) {
    const centered = base.limits;
    const offset = size * 0.06;
    const width = centered
        ? Math.max(base.width, upper?.width || 0, lower?.width || 0)
        : base.width + offset + Math.max(upper?.width || 0, lower?.width || 0);
    const positionX = (box) =>
        centered ? (width - box.width) / 2 : base.width + offset;
    const positions = [{ box: base, x: centered ? positionX(base) : 0, y: 0 }];
    if (upper)
        positions.push({
            box: upper,
            x: positionX(upper),
            y: centered
                ? -base.above - upper.below - offset
                : -Math.max(base.above * 0.65, upper.below + size * 0.24),
        });
    if (lower)
        positions.push({
            box: lower,
            x: positionX(lower),
            y: centered
                ? base.below + lower.above + offset
                : Math.max(
                      base.below * 0.55 + lower.above * 0.55,
                      lower.above - size * 0.13,
                  ),
        });
    return group(positions, width);
}

function radical(body, index, size) {
    const rootWidth = size * 0.73;
    const lead = Math.max(0, (index?.width || 0) - size * 0.29);
    const top = -body.above - size * 0.13;
    const positions = [{ box: body, x: lead + rootWidth + size * 0.08, y: 0 }];
    if (index) positions.push({ box: index, x: 0, y: top + size * 0.42 });
    const width = lead + rootWidth + body.width + size * 0.16;
    const box = group(positions, width, (context, x, y) => {
        context.beginPath();
        context.lineWidth = 0.85;
        context.moveTo(x + lead, y - size * 0.21);
        context.lineTo(x + lead + size * 0.17, y - size * 0.28);
        context.lineTo(x + lead + size * 0.34, y + body.below);
        context.lineTo(x + lead + rootWidth, y + top);
        context.lineTo(x + width, y + top);
        context.stroke();
    });
    box.above = Math.max(box.above, -top);
    return box;
}

function delimiter(value, body, size) {
    if (!value || value === ".") return group([], 0);
    const height = Math.max(size, body.above + body.below);
    const symbol = glyph(mathSymbols[value] || value, size);
    const scale = height / (symbol.above + symbol.below);
    const center = (body.below - body.above) / 2;
    const baseline = center + ((symbol.above - symbol.below) * scale) / 2;
    return {
        width: symbol.width + size * 0.1,
        above: height / 2 - center,
        below: height / 2 + center,
        draw(context, x, y) {
            context.save();
            context.translate(x, y + baseline);
            context.scale(1, scale);
            symbol.draw(context, 0, 0);
            context.restore();
        },
    };
}

function fenced(body, left, right, size) {
    return horizontal([
        delimiter(left, body, size),
        body,
        delimiter(right, body, size),
    ]);
}

function tableMath(rows, environment, size, specification = "") {
    const positions = [];
    const count = Math.max(...rows.map((row) => row.length));
    const columns = Array.from({ length: count }, (_, column) =>
        Math.max(...rows.map((row) => row[column]?.width || 0)),
    );
    const gap = size * 0.68;
    let height = 0;
    for (const row of rows) {
        const above = Math.max(size * 0.76, ...row.map((box) => box.above));
        const below = Math.max(size * 0.23, ...row.map((box) => box.below));
        let x = 0;
        columns.forEach((width, column) => {
            const box = row[column];
            const align =
                specification[column] ||
                (environment === "cases"
                    ? "l"
                    : /^(aligned|align\*?|split)$/.test(environment)
                      ? column % 2
                          ? "l"
                          : "r"
                      : "c");
            if (box)
                positions.push({
                    box,
                    x:
                        x +
                        (width - box.width) *
                            ({ l: 0, c: 0.5, r: 1 }[align] ?? 0.5),
                    y: height + above,
                });
            x += width + gap;
        });
        height += above + below + size * 0.22;
    }
    for (const item of positions)
        item.y -= (height - size * 0.22) / 2 + size * 0.22;
    const body = group(
        positions,
        columns.reduce((total, width) => total + width, 0) + gap * (count - 1),
    );
    const brackets = {
        pmatrix: ["(", ")"],
        bmatrix: ["[", "]"],
        Bmatrix: ["{", "}"],
        vmatrix: ["|", "|"],
        Vmatrix: ["Vert", "Vert"],
        cases: ["{", "."],
    };
    return brackets[environment]
        ? fenced(body, ...brackets[environment], size)
        : body;
}

function accentBox(name, body, size) {
    const top = -body.above - size * 0.09;
    const box = group(
        [{ box: body, x: 0, y: 0 }],
        body.width,
        (context, x, y) => {
            if (name === "underline") {
                line(
                    context,
                    x,
                    y + body.below + 2,
                    x + body.width,
                    y + body.below + 2,
                );
            } else if (
                [
                    "bar",
                    "overline",
                    "vec",
                    "overrightarrow",
                    "overleftarrow",
                ].includes(name)
            ) {
                line(context, x, y + top, x + body.width, y + top);
                if (["vec", "overrightarrow", "overleftarrow"].includes(name)) {
                    const direction = name === "overleftarrow" ? -1 : 1;
                    const tip = direction === 1 ? x + body.width : x;
                    line(
                        context,
                        tip - direction * size * 0.21,
                        y + top - size * 0.15,
                        tip,
                        y + top,
                    );
                    line(
                        context,
                        tip - direction * size * 0.21,
                        y + top + size * 0.15,
                        tip,
                        y + top,
                    );
                }
            } else {
                const mark = glyph(
                    {
                        hat: "ˆ",
                        widehat: "ˆ",
                        tilde: "˜",
                        widetilde: "˜",
                        dot: "˙",
                        ddot: "¨",
                        check: "ˇ",
                        breve: "˘",
                    }[name],
                    size,
                );
                mark.draw(
                    context,
                    x + (body.width - mark.width) / 2,
                    y + top + size * 0.53,
                );
            }
        },
    );
    if (name === "underline") box.below += 3;
    else box.above += size * 0.32;
    return box;
}

function math(source, size) {
    let cursor = 0;
    const current = () => source[cursor] || "";
    const starts = (value) => source.startsWith(value, cursor);
    const skipSpace = () => {
        while (/\s/.test(current())) cursor++;
    };
    const error = (message) => {
        throw new Error(message + " (Zeichen " + (cursor + 1) + ")");
    };

    function commandName() {
        cursor++;
        const name = /^[a-zA-Z]+|^[\s\S]/.exec(source.slice(cursor))?.[0] || "";
        cursor += name.length;
        return name;
    }

    function rawGroup(open = "{", close = "}") {
        skipSpace();
        if (current() !== open) error("Erwartet: " + open);
        const start = ++cursor;
        let depth = 1;
        while (cursor < source.length) {
            const char = source[cursor++];
            if (char === "\\") cursor += cursor < source.length ? 1 : 0;
            else if (char === open) depth++;
            else if (char === close && --depth === 0)
                return source.slice(start, cursor - 1);
        }
        error("Fehlende schließende Klammer " + close);
    }

    function argument(scale, depth) {
        skipSpace();
        if (!current() || current() === "}") error("Fehlendes Argument");
        return atom(scale, depth + 1);
    }

    function readDelimiter() {
        skipSpace();
        if (current() === "\\") return commandName();
        if (!current()) error("Fehlendes Trennzeichen");
        return source[cursor++];
    }

    function environment(name, scale, depth) {
        const specification =
            name === "array" ? rawGroup().replace(/[^lcr]/g, "") : "";
        const rows = [[]];
        const stop = () =>
            starts("\\\\") || starts("\\end{") || current() === "&";
        while (cursor < source.length) {
            rows.at(-1).push(sequence(scale, depth + 1, stop));
            if (starts("\\end{")) {
                cursor += 4;
                if (rawGroup() !== name) error("Unpassendes Umgebungsende");
                if (
                    rows.length > 1 &&
                    rows.at(-1).length === 1 &&
                    !rows.at(-1)[0].width
                )
                    rows.pop();
                return tableMath(rows, name, scale, specification);
            }
            if (starts("\\\\")) {
                cursor += 2;
                if (current() === "[") rawGroup("[", "]");
                rows.push([]);
            } else if (current() === "&") cursor++;
        }
        error("Fehlendes \\end{" + name + "}");
    }

    function command(name, scale, depth) {
        const arg = (value = scale) => argument(value, depth);
        if (
            ["frac", "dfrac", "tfrac", "binom", "dbinom", "tbinom"].includes(
                name,
            )
        ) {
            const choose = name.endsWith("binom");
            const fractionSize = scale * (name.startsWith("d") ? 0.94 : 0.81);
            const box = fraction(
                arg(fractionSize),
                arg(fractionSize),
                scale,
                !choose,
            );
            return choose ? fenced(box, "(", ")", scale) : box;
        }
        if (name === "luecke" || name === "blank") {
            skipSpace();
            const requested =
                current() === "[" ? Number(rawGroup("[", "]")) : 1.15;
            const width =
                scale *
                (Number.isFinite(requested)
                    ? Math.min(8, Math.max(0.7, requested))
                    : 1.15);
            return {
                width,
                above: scale * 0.77,
                below: scale * 0.17,
                draw(context, x, y) {
                    context.lineWidth = Math.max(0.55, scale * 0.045);
                    context.strokeRect(
                        x + scale * 0.07,
                        y - scale * 0.73,
                        width - scale * 0.14,
                        scale * 0.86,
                    );
                },
            };
        }
        if (name === "sqrt") {
            skipSpace();
            const index =
                current() === "["
                    ? math(rawGroup("[", "]"), scale * 0.58)
                    : null;
            return radical(arg(), index, scale);
        }
        if (name === "left") {
            const left = readDelimiter();
            const body = sequence(scale, depth + 1, () =>
                /^\\right(?![a-zA-Z])/.test(source.slice(cursor)),
            );
            if (!starts("\\right")) error("Fehlendes \\right");
            cursor += 6;
            return fenced(body, left, readDelimiter(), scale);
        }
        if (name === "begin") return environment(rawGroup(), scale, depth);
        if (
            ["text", "textrm", "textbf", "textit", "operatorname"].includes(
                name,
            )
        ) {
            if (name === "operatorname" && current() === "*") cursor++;
            const content = rawGroup().replace(/\\([{}%$&#_])/g, "$1");
            const box = glyph(
                content,
                scale,
                "serif",
                { textbf: "bold", textit: "italic" }[name] || "",
            );
            if (name === "operatorname") box.mathClass = "operator";
            return box;
        }
        if (
            [
                "mathrm",
                "mathbf",
                "mathit",
                "mathsf",
                "mathtt",
                "mathbb",
                "mathcal",
                "mathfrak",
                "boldsymbol",
            ].includes(name)
        ) {
            skipSpace();
            const value =
                current() === "{" ? rawGroup() : source[cursor++] || "";
            const family =
                { mathsf: "sans-serif", mathtt: "monospace" }[name] || "serif";
            const style =
                { mathbf: "bold", boldsymbol: "bold", mathit: "italic" }[
                    name
                ] || "";
            const special = {
                mathbb: 0x1d538,
                mathcal: 0x1d49c,
                mathfrak: 0x1d504,
            }[name];
            const exceptions = {
                mathbb: {
                    C: "ℂ",
                    H: "ℍ",
                    N: "ℕ",
                    P: "ℙ",
                    Q: "ℚ",
                    R: "ℝ",
                    Z: "ℤ",
                },
                mathcal: {
                    B: "ℬ",
                    E: "ℰ",
                    F: "ℱ",
                    H: "ℋ",
                    I: "ℐ",
                    L: "ℒ",
                    M: "ℳ",
                    R: "ℛ",
                    e: "ℯ",
                    g: "ℊ",
                    o: "ℴ",
                },
                mathfrak: { C: "ℭ", H: "ℌ", I: "ℑ", R: "ℜ", Z: "ℨ" },
            };
            if (special && /^[A-Za-z0-9]+$/.test(value)) {
                const styled = value.replace(/[A-Za-z0-9]/g, (char) => {
                    if (/[0-9]/.test(char))
                        return name === "mathbb"
                            ? String.fromCodePoint(0x1d7d8 + Number(char))
                            : char;
                    return (
                        exceptions[name][char] ||
                        String.fromCodePoint(
                            special +
                                char.charCodeAt(0) -
                                (/[A-Z]/.test(char) ? 65 : 71),
                        )
                    );
                });
                return glyph(styled, scale);
            }
            return /[\\^_]/.test(value)
                ? math(value, scale)
                : glyph(value, scale, family, style);
        }
        if (
            [
                "vec",
                "bar",
                "overline",
                "underline",
                "hat",
                "widehat",
                "tilde",
                "widetilde",
                "dot",
                "ddot",
                "check",
                "breve",
                "overrightarrow",
                "overleftarrow",
            ].includes(name)
        ) {
            return accentBox(name, arg(), scale);
        }
        if (["overset", "underset", "stackrel"].includes(name)) {
            const annotation = arg(scale * 0.68);
            const base = arg();
            base.limits = true;
            return name === "underset"
                ? scripts(base, null, annotation, scale)
                : scripts(base, annotation, null, scale);
        }
        if (["boxed", "cancel"].includes(name)) {
            const body = arg();
            const pad = scale * 0.16;
            const box = group(
                [{ box: body, x: pad, y: 0 }],
                body.width + 2 * pad,
                (context, x, y) => {
                    if (name === "boxed") {
                        context.lineWidth = 0.7;
                        context.strokeRect(
                            x,
                            y - body.above - pad,
                            body.width + 2 * pad,
                            body.above + body.below + 2 * pad,
                        );
                    } else
                        line(
                            context,
                            x,
                            y + body.below,
                            x + body.width + 2 * pad,
                            y - body.above,
                        );
                },
            );
            box.above += pad;
            box.below += pad;
            return box;
        }
        if (name === "bmod")
            return { ...glyph("mod", scale), mathClass: "binary" };
        if (name === "mod")
            return { ...glyph("mod", scale), mathClass: "operator" };
        if (name === "pmod")
            return horizontal([
                group([], scale * 0.33),
                glyph("(mod ", scale),
                arg(),
                glyph(")", scale),
            ]);
        if (
            [
                "displaystyle",
                "textstyle",
                "scriptstyle",
                "scriptscriptstyle",
            ].includes(name)
        )
            return group([], 0);
        if (name === "middle")
            return delimiter(readDelimiter(), glyph("x", scale), scale);
        if (/^(big|Big|bigg|Bigg)[lrm]?$/.test(name)) {
            const height = { big: 1.25, Big: 1.6, bigg: 1.95, Bigg: 2.35 }[
                name.replace(/[lrm]$/, "")
            ];
            return delimiter(
                readDelimiter(),
                { above: scale * height * 0.7, below: scale * height * 0.3 },
                scale,
            );
        }
        const spacing = {
            ",": 0.17,
            " ": 0.33,
            ":": 0.22,
            ";": 0.28,
            "!": -0.14,
            quad: 1,
            qquad: 2,
        };
        if (Object.hasOwn(spacing, name))
            return {
                ...group([], scale * Number(spacing[name])),
                mathClass: "space",
            };
        if (/^[{}|%$&#_]$/.test(name))
            return glyph(name === "|" ? "‖" : name, scale);
        if (name === "not") {
            const body = arg();
            const box = group(
                [{ box: body, x: 0, y: 0 }],
                body.width,
                (context, x, y) => {
                    line(
                        context,
                        x + body.width * 0.2,
                        y + body.below * 0.35,
                        x + body.width * 0.8,
                        y - body.above * 0.85,
                    );
                },
            );
            box.mathClass = "relation";
            return box;
        }
        if (Object.hasOwn(mathSymbols, name) || mathOperators.has(name)) {
            const box = glyph(
                mathSymbols[name] || name,
                largeOperators.has(name) ? scale * 1.36 : scale,
            );
            box.limits = limitOperators.has(name);
            box.mathClass =
                mathOperators.has(name) || largeOperators.has(name)
                    ? "operator"
                    : mathClass(mathSymbols[name]);
            return box;
        }
        error("Unbekannter Befehl \\" + name);
    }

    function atom(scale, depth) {
        if (depth > 60) error("Die Formel ist zu tief verschachtelt");
        if (current() === "{") {
            cursor++;
            const box = sequence(scale, depth + 1, () => current() === "}");
            if (current() !== "}") error("Fehlende schließende Klammer }");
            cursor++;
            return box;
        }
        if (current() === "\\") return command(commandName(), scale, depth);
        const symbol = String.fromCodePoint(source.codePointAt(cursor));
        cursor += symbol.length;
        if (symbol === "}") error("Unerwartete Klammer }");
        if (symbol === "^" || symbol === "_")
            error("Hoch- oder Tiefstellung ohne Basis");
        const box = glyph(
            symbol === "-" ? "−" : symbol,
            scale,
            "serif",
            /^[a-zA-Z]$/.test(symbol) ? "italic" : "",
        );
        box.mathClass = mathClass(symbol === "-" ? "−" : symbol);
        box.symbol = symbol;
        box.digit = /^[0-9]$/.test(symbol);
        return box;
    }

    function sequence(scale, depth, stop = () => false) {
        const boxes = [];
        skipSpace();
        while (cursor < source.length && !stop()) {
            const base = atom(scale, depth);
            let upper;
            let lower;
            skipSpace();
            if (
                /^\\(?:limits|nolimits)(?![a-zA-Z])/.test(source.slice(cursor))
            ) {
                base.limits = commandName() === "limits";
                skipSpace();
            }
            while (["^", "_", "'"].includes(current())) {
                const marker = source[cursor++];
                if (marker === "'") {
                    const prime = glyph("′", scale * 0.72);
                    upper = upper ? horizontal([upper, prime]) : prime;
                } else if (marker === "^") {
                    if (upper) error("Doppelte Hochstellung");
                    upper = argument(scale * 0.69, depth);
                } else {
                    if (lower) error("Doppelte Tiefstellung");
                    lower = argument(scale * 0.69, depth);
                }
                skipSpace();
            }
            const box =
                upper || lower ? scripts(base, upper, lower, scale) : base;
            box.mathClass = base.mathClass;
            boxes.push(box);
        }
        return mathHorizontal(boxes, scale);
    }

    return sequence(size, 0);
}
