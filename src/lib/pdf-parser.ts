import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs`;

export interface PdfExtractionProgress {
  current: number;
  total: number;
  phase: "reading" | "extracting" | "done";
}

export interface SlideData {
  slideNumber: number;
  text: string;
  fullContent: string;
  hasImages: boolean;
  imageCount: number;
}

export async function extractSlidesFromPDF(
  file: File,
  onProgress?: (progress: PdfExtractionProgress) => void
): Promise<SlideData[]> {
  onProgress?.({ current: 0, total: 1, phase: "reading" });

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const totalPages = pdf.numPages;
  const slides: SlideData[] = [];

  for (let i = 1; i <= totalPages; i++) {
    onProgress?.({ current: i, total: totalPages, phase: "extracting" });

    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item: any) => item.str)
      .join(" ")
      // Remove null bytes / control chars that the database rejects
      // ("unsupported Unicode escape sequence") and lone surrogates.
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
      .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "")
      .trim();

    const ops = await page.getOperatorList();
    const imageCount = ops.fnArray.filter(
      (fn: number) => fn === pdfjsLib.OPS.paintImageXObject || fn === pdfjsLib.OPS.paintXObject
    ).length;

    let fullContent = `--- Folie ${i} ---\n${text}`;
    if (imageCount > 0) {
      fullContent += `\n[Diese Folie enthält ${imageCount} Grafik(en)/Abbildung(en)]`;
    }

    if (text || imageCount > 0) {
      slides.push({
        slideNumber: i,
        text,
        fullContent,
        hasImages: imageCount > 0,
        imageCount,
      });
    }
  }

  onProgress?.({ current: totalPages, total: totalPages, phase: "done" });
  return slides;
}

export async function extractTextFromPDF(
  file: File,
  onProgress?: (progress: PdfExtractionProgress) => void
): Promise<string> {
  const slides = await extractSlidesFromPDF(file, onProgress);
  return slides.map(s => s.fullContent).join("\n\n");
}
