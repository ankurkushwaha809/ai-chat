import PptxGenJS from "pptxgenjs";

const SLIDE_WIDTH = 13.333;
const SLIDE_HEIGHT = 7.5;

const THEME = {
  bgDark: "0B1020",
  bgSlide: "0F172A",
  surface: "172036",
  surfaceAlt: "1E2942",
  border: "2E3D5E",
  primary: "6366F1", // Indigo
  violet: "8B5CF6", // Violet
  cyan: "22D3EE", // Cyan accent
  emerald: "34D399", // Emerald accent
  amber: "FBBF24", // Amber accent
  textPrimary: "F8FAFC",
  textSecondary: "CBD5E1",
  textMuted: "94A3B8"
};

const ACCENTS = [THEME.primary, THEME.cyan, THEME.violet, THEME.emerald, THEME.amber];

const makeFileName = (title) => {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${slug || "smartchat-presentation"}.pptx`;
};

const splitBullet = (raw) => {
  const text = String(raw || "").trim();
  const colonIdx = text.indexOf(":");
  if (colonIdx > 0 && colonIdx <= 42 && colonIdx < text.length - 1) {
    return {
      heading: text.slice(0, colonIdx).trim(),
      body: text.slice(colonIdx + 1).trim()
    };
  }
  return { heading: null, body: text };
};

const addAmbientOrbs = (slide, pptx, variant = 0) => {
  // Subtle translucent geometric glow shapes inspired by Gamma AI decks
  slide.addShape(pptx.ShapeType.ellipse, {
    x: variant % 2 === 0 ? 9.8 : -1.8,
    y: variant % 2 === 0 ? -1.4 : 4.6,
    w: 5.2,
    h: 5.2,
    fill: { color: THEME.primary, transparency: 88 },
    line: { color: THEME.primary, transparency: 100 }
  });
  slide.addShape(pptx.ShapeType.ellipse, {
    x: variant % 2 === 0 ? -1.2 : 10.1,
    y: variant % 2 === 0 ? 5.1 : -1.2,
    w: 4.1,
    h: 4.1,
    fill: { color: THEME.cyan, transparency: 91 },
    line: { color: THEME.cyan, transparency: 100 }
  });
};

const addSlideChrome = (slide, pptx, presentationTitle, slideNumber, totalSlides) => {
  // Top thin multi-color accent bar
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: SLIDE_WIDTH * 0.45,
    h: 0.08,
    fill: { color: THEME.primary },
    line: { color: THEME.primary, transparency: 100 }
  });
  slide.addShape(pptx.ShapeType.rect, {
    x: SLIDE_WIDTH * 0.45,
    y: 0,
    w: SLIDE_WIDTH * 0.3,
    h: 0.08,
    fill: { color: THEME.violet },
    line: { color: THEME.violet, transparency: 100 }
  });
  slide.addShape(pptx.ShapeType.rect, {
    x: SLIDE_WIDTH * 0.75,
    y: 0,
    w: SLIDE_WIDTH * 0.25,
    h: 0.08,
    fill: { color: THEME.cyan },
    line: { color: THEME.cyan, transparency: 100 }
  });

  // Footer divider
  slide.addShape(pptx.ShapeType.line, {
    x: 0.75,
    y: 6.95,
    w: SLIDE_WIDTH - 1.5,
    h: 0,
    line: { color: THEME.border, width: 0.75 }
  });

  // Footer deck title & brand mark
  slide.addText(
    [
      { text: "SMARTCHAT  ", options: { color: THEME.cyan, bold: true } },
      { text: `•  ${presentationTitle.slice(0, 62)}`, options: { color: THEME.textMuted } }
    ],
    {
      x: 0.75,
      y: 7.03,
      w: 9.8,
      h: 0.3,
      fontFace: "Aptos",
      fontSize: 9,
      margin: 0
    }
  );

  // Page pill
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 11.55,
    y: 7.02,
    w: 1.03,
    h: 0.3,
    rectRadius: 0.14,
    fill: { color: THEME.surfaceAlt },
    line: { color: THEME.border, width: 0.6 }
  });
  slide.addText(`${String(slideNumber).padStart(2, "0")} / ${String(totalSlides).padStart(2, "0")}`, {
    x: 11.55,
    y: 7.02,
    w: 1.03,
    h: 0.3,
    fontFace: "Aptos",
    fontSize: 9,
    bold: true,
    color: THEME.textSecondary,
    align: "center",
    valign: "mid",
    margin: 0
  });
};

const addCoverSlide = (pptx, safeTitle, contentSlideCount, totalSlides) => {
  const cover = pptx.addSlide();
  cover.background = { color: THEME.bgDark };
  addAmbientOrbs(cover, pptx, 0);

  // Left vertical glowing accent rail
  cover.addShape(pptx.ShapeType.roundRect, {
    x: 0.85,
    y: 1.95,
    w: 0.1,
    h: 3.15,
    rectRadius: 0.05,
    fill: { color: THEME.primary },
    line: { color: THEME.primary, transparency: 100 }
  });

  // Decorative floating glass card on the right
  cover.addShape(pptx.ShapeType.roundRect, {
    x: 9.45,
    y: 1.55,
    w: 3.05,
    h: 4.15,
    rectRadius: 0.22,
    fill: { color: THEME.surface, transparency: 25 },
    line: { color: THEME.border, width: 1 }
  });
  cover.addText("DECK OVERVIEW", {
    x: 9.75,
    y: 1.9,
    w: 2.45,
    h: 0.3,
    fontFace: "Aptos",
    fontSize: 9,
    bold: true,
    color: THEME.cyan,
    margin: 0
  });
  cover.addText(`${contentSlideCount}`, {
    x: 9.75,
    y: 2.35,
    w: 2.45,
    h: 0.9,
    fontFace: "Aptos Display",
    fontSize: 44,
    bold: true,
    color: THEME.textPrimary,
    margin: 0
  });
  cover.addText("Core Topic Slides", {
    x: 9.75,
    y: 3.25,
    w: 2.45,
    h: 0.35,
    fontFace: "Aptos",
    fontSize: 12,
    color: THEME.textSecondary,
    margin: 0
  });
  cover.addShape(pptx.ShapeType.line, {
    x: 9.75,
    y: 3.85,
    w: 2.45,
    h: 0,
    line: { color: THEME.border, width: 0.75 }
  });
  const stats = [
    { label: "Format", value: "16:9 Widescreen" },
    { label: "Total Slides", value: `${totalSlides} Slides` },
    { label: "Style", value: "Executive Dark" }
  ];
  stats.forEach((item, i) => {
    cover.addText(
      [
        { text: `${item.label}\n`, options: { fontSize: 8.5, color: THEME.textMuted } },
        { text: item.value, options: { fontSize: 11.5, bold: true, color: THEME.textPrimary } }
      ],
      {
        x: 9.75,
        y: 4.05 + i * 0.52,
        w: 2.45,
        h: 0.45,
        fontFace: "Aptos",
        margin: 0
      }
    );
  });

  // Brand badge pill
  cover.addShape(pptx.ShapeType.roundRect, {
    x: 0.85,
    y: 0.95,
    w: 2.1,
    h: 0.42,
    rectRadius: 0.2,
    fill: { color: THEME.surfaceAlt },
    line: { color: THEME.primary, width: 1 }
  });
  cover.addText("✦  SMARTCHAT STUDIO", {
    x: 0.85,
    y: 0.95,
    w: 2.1,
    h: 0.42,
    fontFace: "Aptos",
    fontSize: 10,
    bold: true,
    color: THEME.cyan,
    align: "center",
    valign: "mid",
    margin: 0
  });

  // Main title
  cover.addText(safeTitle, {
    x: 1.2,
    y: 1.95,
    w: 7.9,
    h: 2.3,
    fontFace: "Aptos Display",
    fontSize: safeTitle.length > 48 ? 32 : 38,
    bold: true,
    color: THEME.textPrimary,
    valign: "mid",
    margin: 0
  });

  // Subtitle
  cover.addText("Structured insights, clean visuals, and executive-ready takeaways.", {
    x: 1.2,
    y: 4.45,
    w: 7.6,
    h: 0.55,
    fontFace: "Aptos",
    fontSize: 14,
    color: THEME.textSecondary,
    margin: 0
  });

  // Bottom accent pills
  ["DESIGNED WITH SMARTCHAT", "16:9 HD DECK"].forEach((label, idx) => {
    cover.addShape(pptx.ShapeType.roundRect, {
      x: 0.85 + idx * 2.55,
      y: 6.45,
      w: idx === 0 ? 2.35 : 1.75,
      h: 0.36,
      rectRadius: 0.16,
      fill: { color: THEME.surface },
      line: { color: THEME.border, width: 0.75 }
    });
    cover.addText(label, {
      x: 0.85 + idx * 2.55,
      y: 6.45,
      w: idx === 0 ? 2.35 : 1.75,
      h: 0.36,
      fontFace: "Aptos",
      fontSize: 8.5,
      bold: true,
      color: THEME.textMuted,
      align: "center",
      valign: "mid",
      margin: 0
    });
  });
};

const renderCardGridSlide = (slide, pptx, content, index) => {
  const bullets = content.bullets.slice(0, 5);
  const cols = bullets.length <= 2 ? bullets.length : 2;
  const rows = Math.ceil(bullets.length / cols);
  const gapX = 0.38;
  const gapY = 0.32;
  const startX = 0.75;
  const startY = 1.85;
  const gridW = SLIDE_WIDTH - 1.5;
  const gridH = 4.75;
  const cardW = (gridW - gapX * (cols - 1)) / cols;
  const cardH = (gridH - gapY * (rows - 1)) / rows;

  bullets.forEach((raw, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const isLastOdd = bullets.length % 2 === 1 && bullets.length > 2 && i === bullets.length - 1;
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);
    const w = isLastOdd ? gridW : cardW;
    const accent = ACCENTS[(index + i) % ACCENTS.length];
    const { heading, body } = splitBullet(raw);

    slide.addShape(pptx.ShapeType.roundRect, {
      x,
      y,
      w,
      h: cardH,
      rectRadius: 0.16,
      fill: { color: THEME.surface },
      line: { color: THEME.border, width: 0.9 }
    });

    // Top-left accent strip inside card
    slide.addShape(pptx.ShapeType.roundRect, {
      x: x + 0.28,
      y: y + 0.26,
      w: 0.56,
      h: 0.34,
      rectRadius: 0.12,
      fill: { color: accent, transparency: 80 },
      line: { color: accent, width: 0.8 }
    });
    slide.addText(String(i + 1).padStart(2, "0"), {
      x: x + 0.28,
      y: y + 0.26,
      w: 0.56,
      h: 0.34,
      fontFace: "Aptos",
      fontSize: 10,
      bold: true,
      color: accent,
      align: "center",
      valign: "mid",
      margin: 0
    });

    if (heading) {
      slide.addText(heading, {
        x: x + 0.28,
        y: y + 0.72,
        w: w - 0.56,
        h: 0.38,
        fontFace: "Aptos Display",
        fontSize: 15,
        bold: true,
        color: THEME.textPrimary,
        margin: 0
      });
      slide.addText(body, {
        x: x + 0.28,
        y: y + 1.1,
        w: w - 0.56,
        h: Math.max(0.45, cardH - 1.25),
        fontFace: "Aptos",
        fontSize: 12.5,
        color: THEME.textSecondary,
        valign: "top",
        margin: 0
      });
    } else {
      slide.addText(body, {
        x: x + 0.28,
        y: y + 0.72,
        w: w - 0.56,
        h: Math.max(0.5, cardH - 0.88),
        fontFace: "Aptos",
        fontSize: 13.5,
        color: THEME.textPrimary,
        valign: "top",
        margin: 0
      });
    }
  });
};

const renderSplitHeroSlide = (slide, pptx, content, index) => {
  // Left hero accent panel
  const accent = ACCENTS[index % ACCENTS.length];
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.75,
    y: 0.72,
    w: 4.15,
    h: 5.95,
    rectRadius: 0.2,
    fill: { color: THEME.surfaceAlt },
    line: { color: accent, width: 1.2 }
  });
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 1.1,
    y: 1.15,
    w: 1.45,
    h: 0.34,
    rectRadius: 0.14,
    fill: { color: accent, transparency: 80 },
    line: { color: accent, width: 0.75 }
  });
  slide.addText(`SECTION ${String(index + 1).padStart(2, "0")}`, {
    x: 1.1,
    y: 1.15,
    w: 1.45,
    h: 0.34,
    fontFace: "Aptos",
    fontSize: 9,
    bold: true,
    color: accent,
    align: "center",
    valign: "mid",
    margin: 0
  });
  slide.addText(String(index + 1).padStart(2, "0"), {
    x: 1.05,
    y: 1.75,
    w: 3.4,
    h: 1.2,
    fontFace: "Aptos Display",
    fontSize: 56,
    bold: true,
    color: accent,
    transparency: 20,
    margin: 0
  });
  slide.addText(content.title, {
    x: 1.1,
    y: 3.05,
    w: 3.45,
    h: 2.35,
    fontFace: "Aptos Display",
    fontSize: 24,
    bold: true,
    color: THEME.textPrimary,
    valign: "top",
    margin: 0
  });

  // Right stacked highlight rows
  const bullets = content.bullets.slice(0, 5);
  const gap = 0.22;
  const startY = 0.72;
  const totalH = 5.95;
  const rowH = (totalH - gap * (bullets.length - 1)) / bullets.length;

  bullets.forEach((raw, i) => {
    const y = startY + i * (rowH + gap);
    const rowAccent = ACCENTS[(index + i + 1) % ACCENTS.length];
    const { heading, body } = splitBullet(raw);

    slide.addShape(pptx.ShapeType.roundRect, {
      x: 5.25,
      y,
      w: 7.33,
      h: rowH,
      rectRadius: 0.14,
      fill: { color: THEME.surface },
      line: { color: THEME.border, width: 0.85 }
    });
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 5.25,
      y: y + 0.18,
      w: 0.08,
      h: Math.max(0.3, rowH - 0.36),
      rectRadius: 0.04,
      fill: { color: rowAccent },
      line: { color: rowAccent, transparency: 100 }
    });

    slide.addText(
      heading
        ? [
            { text: `${heading}:  `, options: { bold: true, color: THEME.textPrimary } },
            { text: body, options: { color: THEME.textSecondary } }
          ]
        : [{ text: body, options: { color: THEME.textPrimary } }],
      {
        x: 5.58,
        y: y + 0.1,
        w: 6.72,
        h: rowH - 0.2,
        fontFace: "Aptos",
        fontSize: bullets.length >= 5 ? 12.5 : 13.5,
        valign: "mid",
        margin: 0
      }
    );
  });
};

const renderMatrixSlide = (slide, pptx, content, index) => {
  const bullets = content.bullets.slice(0, 5);
  const startY = 1.9;
  const availH = 4.65;
  const gap = 0.22;
  const itemH = (availH - gap * (bullets.length - 1)) / bullets.length;

  bullets.forEach((raw, i) => {
    const y = startY + i * (itemH + gap);
    const accent = ACCENTS[(index + i) % ACCENTS.length];
    const { heading, body } = splitBullet(raw);

    // Sleek full-width step bar
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.75,
      y,
      w: SLIDE_WIDTH - 1.5,
      h: itemH,
      rectRadius: 0.14,
      fill: { color: THEME.surface },
      line: { color: THEME.border, width: 0.85 }
    });

    // Circular number badge
    const badgeSize = Math.min(0.56, Math.max(0.42, itemH - 0.3));
    slide.addShape(pptx.ShapeType.ellipse, {
      x: 1.0,
      y: y + (itemH - badgeSize) / 2,
      w: badgeSize,
      h: badgeSize,
      fill: { color: accent },
      line: { color: accent, transparency: 100 }
    });
    slide.addText(String(i + 1), {
      x: 1.0,
      y: y + (itemH - badgeSize) / 2,
      w: badgeSize,
      h: badgeSize,
      fontFace: "Aptos",
      fontSize: 12,
      bold: true,
      color: THEME.bgDark,
      align: "center",
      valign: "mid",
      margin: 0
    });

    slide.addText(
      heading
        ? [
            { text: `${heading}  `, options: { bold: true, color: THEME.textPrimary, fontSize: 14 } },
            { text: `—  ${body}`, options: { color: THEME.textSecondary, fontSize: 13 } }
          ]
        : [{ text: body, options: { color: THEME.textPrimary, fontSize: 13.5 } }],
      {
        x: 1.8,
        y: y + 0.08,
        w: 10.45,
        h: itemH - 0.16,
        fontFace: "Aptos",
        valign: "mid",
        margin: 0
      }
    );
  });
};

const addClosingSlide = (pptx, safeTitle, totalSlides) => {
  const slide = pptx.addSlide();
  slide.background = { color: THEME.bgDark };
  addAmbientOrbs(slide, pptx, 1);

  slide.addShape(pptx.ShapeType.roundRect, {
    x: 2.15,
    y: 1.9,
    w: 9.03,
    h: 3.7,
    rectRadius: 0.24,
    fill: { color: THEME.surface, transparency: 25 },
    line: { color: THEME.primary, width: 1.2 }
  });

  slide.addText("THANK YOU", {
    x: 2.55,
    y: 2.45,
    w: 8.23,
    h: 0.35,
    fontFace: "Aptos",
    fontSize: 11,
    bold: true,
    color: THEME.cyan,
    align: "center",
    margin: 0
  });
  slide.addText("Questions & Discussion", {
    x: 2.55,
    y: 2.9,
    w: 8.23,
    h: 1.0,
    fontFace: "Aptos Display",
    fontSize: 38,
    bold: true,
    color: THEME.textPrimary,
    align: "center",
    margin: 0
  });
  slide.addText(safeTitle, {
    x: 2.9,
    y: 4.0,
    w: 7.53,
    h: 0.55,
    fontFace: "Aptos",
    fontSize: 14,
    color: THEME.textSecondary,
    align: "center",
    margin: 0
  });
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 5.5,
    y: 4.75,
    w: 2.33,
    h: 0.4,
    rectRadius: 0.18,
    fill: { color: THEME.primary },
    line: { color: THEME.primary, transparency: 100 }
  });
  slide.addText("Generated with SmartChat", {
    x: 5.5,
    y: 4.75,
    w: 2.33,
    h: 0.4,
    fontFace: "Aptos",
    fontSize: 10,
    bold: true,
    color: THEME.textPrimary,
    align: "center",
    valign: "mid",
    margin: 0
  });

  addSlideChrome(slide, pptx, safeTitle, totalSlides, totalSlides);
};

export const createPptArtifact = async ({ title, slides }) => {
  const safeTitle = String(title || "").trim();
  if (!safeTitle || !Array.isArray(slides) || slides.length === 0) {
    throw new Error("Cannot create a PowerPoint without a title and slides.");
  }

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.author = "SmartChat";
  pptx.subject = "Generated presentation";
  pptx.title = safeTitle;
  pptx.theme = {
    headFontFace: "Aptos Display",
    bodyFontFace: "Aptos"
  };

  const totalSlides = slides.length + 2; // cover + content slides + closing
  addCoverSlide(pptx, safeTitle, slides.length, totalSlides);

  slides.forEach((content, index) => {
    const slide = pptx.addSlide();
    slide.background = { color: THEME.bgSlide };
    addAmbientOrbs(slide, pptx, index + 1);

    const layoutType = index % 3;
    if (layoutType === 1) {
      renderSplitHeroSlide(slide, pptx, content, index);
    } else {
      // Standard Gamma-style header badge + title for card grid and timeline layouts
      const accent = ACCENTS[index % ACCENTS.length];
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.75,
        y: 0.55,
        w: 1.4,
        h: 0.34,
        rectRadius: 0.14,
        fill: { color: accent, transparency: 80 },
        line: { color: accent, width: 0.75 }
      });
      slide.addText(`SLIDE ${String(index + 1).padStart(2, "0")}`, {
        x: 0.75,
        y: 0.55,
        w: 1.4,
        h: 0.34,
        fontFace: "Aptos",
        fontSize: 9,
        bold: true,
        color: accent,
        align: "center",
        valign: "mid",
        margin: 0
      });
      slide.addText(content.title, {
        x: 0.75,
        y: 0.98,
        w: SLIDE_WIDTH - 1.5,
        h: 0.65,
        fontFace: "Aptos Display",
        fontSize: 27,
        bold: true,
        color: THEME.textPrimary,
        margin: 0
      });

      if (layoutType === 0) {
        renderCardGridSlide(slide, pptx, content, index);
      } else {
        renderMatrixSlide(slide, pptx, content, index);
      }
    }

    addSlideChrome(slide, pptx, safeTitle, index + 2, totalSlides);
  });

  addClosingSlide(pptx, safeTitle, totalSlides);

  const buffer = Buffer.from(
    await pptx.write({ outputType: "nodebuffer", compression: true })
  );

  return {
    id: Date.now(),
    type: "pptx",
    title: safeTitle,
    files: [
      {
        name: makeFileName(safeTitle),
        content: buffer.toString("base64")
      }
    ],
    createdAt: new Date().toISOString()
  };
};
