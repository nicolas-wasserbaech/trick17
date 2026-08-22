import { SlideData, extractSlidesFromPDF } from "./pdf-parser";

export type SupportedKind = "pdf" | "ipynb" | "markdown" | "docx" | "text";

export const ACCEPTED_EXTENSIONS = [".pdf", ".ipynb", ".md", ".markdown", ".docx", ".txt", ".csv", ".rtf"];

export function getFileKind(file: File): SupportedKind | null {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "pdf";
  if (name.endsWith(".ipynb")) return "ipynb";
  if (name.endsWith(".md") || name.endsWith(".markdown")) return "markdown";
  if (name.endsWith(".docx")) return "docx";
  if (name.endsWith(".txt") || name.endsWith(".csv") || name.endsWith(".rtf")) return "text";
  if (file.type.startsWith("text/")) return "text";
  return null;
}

export function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^./\\]+$/, "");
}

/** Label used in the UI for a single unit of content. */
export function unitLabel(kind: SupportedKind): string {
  switch (kind) {
    case "pdf":
      return "Folie";
    case "ipynb":
      return "Zelle";
    default:
      return "Abschnitt";
  }
}

function chunkText(text: string, maxChars = 2500): string[] {
  const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  for (const p of paragraphs) {
    if (current && current.length + p.length + 2 > maxChars) {
      chunks.push(current);
      current = p;
    } else {
      current = current ? `${current}\n\n${p}` : p;
    }
  }
  if (current) chunks.push(current);
  return chunks.length ? chunks : [text.trim()].filter(Boolean);
}

/** Split markdown by top-level-ish headings, falling back to size chunks. */
function splitMarkdown(md: string): string[] {
  const lines = md.split(/\r?\n/);
  const sections: string[] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (/^#{1,3}\s/.test(line) && current.some((l) => l.trim())) {
      sections.push(current.join("\n").trim());
      current = [line];
    } else {
      current.push(line);
    }
  }
  if (current.some((l) => l.trim())) sections.push(current.join("\n").trim());
  const result: string[] = [];
  for (const s of sections) {
    if (s.length > 4000) result.push(...chunkText(s, 2500));
    else result.push(s);
  }
  return result.filter(Boolean);
}

async function parseIpynb(file: File, label: string): Promise<SlideData[]> {
  const raw = await file.text();
  const nb = JSON.parse(raw);
  const cells: any[] = Array.isArray(nb.cells) ? nb.cells : [];
  const slides: SlideData[] = [];
  let n = 0;

  for (const cell of cells) {
    const source = Array.isArray(cell.source) ? cell.source.join("") : String(cell.source ?? "");
    const trimmed = source.trim();
    let imageCount = 0;
    let outputText = "";

    for (const out of cell.outputs ?? []) {
      const data = out.data ?? {};
      if (Object.keys(data).some((k) => k.startsWith("image/"))) imageCount++;
      if (data["text/plain"]) {
        const t = Array.isArray(data["text/plain"]) ? data["text/plain"].join("") : data["text/plain"];
        outputText += `\n${t}`;
      }
      if (out.text) {
        outputText += `\n${Array.isArray(out.text) ? out.text.join("") : out.text}`;
      }
    }

    if (!trimmed && !imageCount && !outputText.trim()) continue;
    n++;

    const isCode = cell.cell_type === "code";
    let body = isCode ? `\`\`\`python\n${trimmed}\n\`\`\`` : trimmed;
    if (outputText.trim()) body += `\n\nAusgabe:\n${outputText.trim().slice(0, 1500)}`;

    let fullContent = `--- ${label} ${n} (${isCode ? "Code" : "Text"}) ---\n${body}`;
    if (imageCount > 0) fullContent += `\n[Diese Zelle enthält ${imageCount} Grafik(en)/Abbildung(en)]`;

    slides.push({
      slideNumber: n,
      text: trimmed || outputText.trim(),
      fullContent,
      hasImages: imageCount > 0,
      imageCount,
    });
  }
  return slides;
}

async function parseDocx(file: File, label: string): Promise<SlideData[]> {
  const mammoth = await import("mammoth/mammoth.browser");
  const arrayBuffer = await file.arrayBuffer();
  const result = await (mammoth as any).extractRawText({ arrayBuffer });
  return textToSlides(result.value ?? "", label);
}

function textToSlides(text: string, label: string): SlideData[] {
  return chunkText(text).map((chunk, i) => ({
    slideNumber: i + 1,
    text: chunk,
    fullContent: `--- ${label} ${i + 1} ---\n${chunk}`,
    hasImages: false,
    imageCount: 0,
  }));
}

function markdownToSlides(md: string, label: string): SlideData[] {
  return splitMarkdown(md).map((chunk, i) => ({
    slideNumber: i + 1,
    text: chunk.replace(/^#+\s*/gm, ""),
    fullContent: `--- ${label} ${i + 1} ---\n${chunk}`,
    hasImages: /!\[.*?\]\(.*?\)/.test(chunk),
    imageCount: (chunk.match(/!\[.*?\]\(.*?\)/g) ?? []).length,
  }));
}

/** Extracts content units ("slides") from any supported document type. */
export async function extractDocumentSections(file: File): Promise<{ kind: SupportedKind; slides: SlideData[] }> {
  const kind = getFileKind(file);
  if (!kind) throw new Error("Nicht unterstütztes Dateiformat");
  const label = unitLabel(kind);

  switch (kind) {
    case "pdf":
      return { kind, slides: await extractSlidesFromPDF(file) };
    case "ipynb":
      return { kind, slides: await parseIpynb(file, label) };
    case "markdown":
      return { kind, slides: markdownToSlides(await file.text(), label) };
    case "docx":
      return { kind, slides: await parseDocx(file, label) };
    default:
      return { kind, slides: textToSlides(await file.text(), label) };
  }
}
