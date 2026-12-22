import PDFDocument from "pdfkit";

const stripInlineMarkdown = (value) =>
  value
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~`]/g, "");

const parseTableRow = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());

const isMarkdownBlock = (line) =>
  /^\s*(?:#{1,6}\s|[-*+]\s|\d+\.\s|> ?|```|\||---+)/.test(line);

const renderTable = (doc, rows) => {
  const columnCount = Math.max(...rows.map((row) => row.length));
  const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const columnWidth = contentWidth / columnCount;
  const bottom = doc.page.height - doc.page.margins.bottom;

  rows.forEach((row, rowIndex) => {
    const cells = Array.from({ length: columnCount }, (_, index) =>
      stripInlineMarkdown(row[index] || "")
    );
    const font = rowIndex === 0 ? "Helvetica-Bold" : "Helvetica";
    doc.font(font).fontSize(9);
    const rowHeight = Math.max(
      24,
      ...cells.map(
        (cell) =>
          doc.heightOfString(cell, {
            width: columnWidth - 12,
            lineGap: 2
          }) + 12
      )
    );

    if (doc.y + rowHeight > bottom) {
      doc.addPage();
    }

    const top = doc.y;
    cells.forEach((cell, columnIndex) => {
      const left = doc.page.margins.left + columnWidth * columnIndex;
      doc
        .rect(left, top, columnWidth, rowHeight)
        .fillAndStroke(rowIndex === 0 ? "#EEF2FF" : "#FFFFFF", "#CBD5E1");
      doc
        .font(font)
        .fontSize(9)
        .fillColor("#1F2937")
        .text(cell, left + 6, top + 6, {
          width: columnWidth - 12,
          lineGap: 2
        });
    });

    doc.y = top + rowHeight;
  });

  doc.moveDown(0.6);
};

const renderCodeBlock = (doc, code) => {
  const left = doc.page.margins.left;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const textWidth = width - 16;
  const bottom = doc.page.height - doc.page.margins.bottom;

  doc.font("Courier").fontSize(9);
  const height = doc.heightOfString(code, { width: textWidth, lineGap: 2 }) + 16;
  if (doc.y + height > bottom) {
    doc.addPage();
  }

  const top = doc.y;
  doc.rect(left, top, width, height).fill("#F3F4F6");
  doc
    .font("Courier")
    .fontSize(9)
    .fillColor("#111827")
    .text(code, left + 8, top + 8, { width: textWidth, lineGap: 2 });
  doc.y = top + height;
  doc.moveDown(0.5);
};

const renderMarkdown = (doc, markdown) => {
  const lines = markdown.split(/\r?\n/);
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      doc.moveDown(0.35);
      index += 1;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const codeLines = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        codeLines.push(lines[index]);
        index += 1;
      }
      index += 1;
      renderCodeBlock(doc, codeLines.join("\n"));
      continue;
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const sizes = [22, 18, 14];
      doc
        .font("Helvetica-Bold")
        .fontSize(sizes[Math.min(heading[1].length - 1, sizes.length - 1)])
        .fillColor("#111827")
        .text(stripInlineMarkdown(heading[2]), { lineGap: 2 });
      doc.moveDown(0.35);
      index += 1;
      continue;
    }

    if (trimmed.startsWith("|")) {
      const rows = [];
      while (index < lines.length && lines[index].trim().startsWith("|")) {
        const cells = parseTableRow(lines[index]);
        if (!cells.every((cell) => /^:?-{3,}:?$/.test(cell))) {
          rows.push(cells);
        }
        index += 1;
      }
      if (rows.length) {
        renderTable(doc, rows);
      }
      continue;
    }

    const bullet = trimmed.match(/^[-*+]\s+(.+)$/);
    if (bullet) {
      doc
        .font("Helvetica")
        .fontSize(11)
        .fillColor("#1F2937")
        .text(`• ${stripInlineMarkdown(bullet[1])}`, { indent: 10, lineGap: 3 });
      index += 1;
      continue;
    }

    const numbered = trimmed.match(/^(\d+\.)\s+(.+)$/);
    if (numbered) {
      doc
        .font("Helvetica")
        .fontSize(11)
        .fillColor("#1F2937")
        .text(`${numbered[1]} ${stripInlineMarkdown(numbered[2])}`, {
          indent: 10,
          lineGap: 3
        });
      index += 1;
      continue;
    }

    if (trimmed.startsWith(">")) {
      doc
        .font("Helvetica-Oblique")
        .fontSize(10)
        .fillColor("#4B5563")
        .text(stripInlineMarkdown(trimmed.replace(/^>\s?/, "")), {
          indent: 14,
          lineGap: 3
        });
      index += 1;
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      const y = doc.y + 4;
      doc
        .moveTo(doc.page.margins.left, y)
        .lineTo(doc.page.width - doc.page.margins.right, y)
        .strokeColor("#CBD5E1")
        .stroke();
      doc.y = y + 8;
      index += 1;
      continue;
    }

    const paragraph = [trimmed];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !isMarkdownBlock(lines[index])
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#1F2937")
      .text(stripInlineMarkdown(paragraph.join(" ")), { lineGap: 4 });
    doc.moveDown(0.3);
  }
};

const getTitle = (markdown) => {
  const heading = markdown.match(/^#{1,3}\s+(.+)$/m);
  return heading
    ? stripInlineMarkdown(heading[1])
        .replace(/\s*\(ready for pdf\)\s*$/i, "")
        .trim()
    : "SmartChat Guide";
};

const getFileName = (title) => {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${slug || "smartchat-guide"}.pdf`;
};

export const isPdfGenerationRequest = (prompt) => {
  const normalized = String(prompt || "").trim();
  const hasPdf = /\bpdfs?\b/i.test(normalized);
  const asksHowTo =
    /\b(?:how|explain|steps|instructions)\b[\s\S]{0,80}\b(?:create|generate|make|export)\b[\s\S]{0,80}\bpdfs?\b/i.test(
      normalized
    );
  const asksToCreate =
    /\b(?:create|generate|make|produce|export|download|write)\b[\s\S]{0,80}\bpdfs?\b/i.test(
      normalized
    );
  const asksForPdf =
    /\b(?:i need|i want|i'd like)\b[\s\S]{0,50}\bpdfs?\b/i.test(normalized);

  return hasPdf && !asksHowTo && (asksToCreate || asksForPdf);
};

export const cleanPdfDocumentContent = (content) => {
  const markdown = String(content || "").trim();
  const firstHeading = markdown.search(/^#{1,3}\s+\S/m);
  let document = firstHeading >= 0 ? markdown.slice(firstHeading) : markdown;
  const exportSection = document.search(
    /^#{1,6}\s+(?:how\s+to\s+(?:turn|convert|create|make|export|download|save)\b|option\s+\d+\b|quick\s+(?:python\s+)?script\b|steps?\s+to\s+run\b).*$/im
  );

  if (exportSection >= 0) {
    document = document.slice(0, exportSection);
  }

  return document.replace(/(?:\r?\n\s*---+\s*)+$/, "").trim();
};

export const createPdfArtifact = async (content) => {
  const markdown = cleanPdfDocumentContent(content);
  if (!markdown) {
    throw new Error("Cannot create a PDF from an empty response.");
  }

  const title = getTitle(markdown);
  const chunks = [];
  const pdfBuffer = await new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 52,
      info: { Title: title, Author: "SmartChat" }
    });

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    renderMarkdown(doc, markdown);
    doc.end();
  });

  return {
    id: Date.now(),
    type: "pdf",
    title,
    files: [
      {
        name: getFileName(title),
        content: pdfBuffer.toString("base64")
      }
    ],
    createdAt: new Date().toISOString()
  };
};
