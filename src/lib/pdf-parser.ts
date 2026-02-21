import * as pdfjsLib from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs`;

export interface PdfExtractionProgress {
  current: number;
  total: number;
  phase: "reading" | "extracting" | "done";
}

export async function extractTextFromPDF(
  file: File,
  onProgress?: (progress: PdfExtractionProgress) => void
): Promise<string> {
  onProgress?.({ current: 0, total: 1, phase: "reading" });

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const totalPages = pdf.numPages;
  const pages: string[] = [];

  for (let i = 1; i <= totalPages; i++) {
    onProgress?.({ current: i, total: totalPages, phase: "extracting" });

    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item: any) => item.str)
      .join(" ")
      .trim();

    // Also check for images/figures on the page
    const ops = await page.getOperatorList();
    const imageCount = ops.fnArray.filter(
      (fn: number) => fn === pdfjsLib.OPS.paintImageXObject || fn === pdfjsLib.OPS.paintXObject
    ).length;

    let pageContent = `--- Folie ${i} ---\n${text}`;
    if (imageCount > 0) {
      pageContent += `\n[Diese Folie enthält ${imageCount} Grafik(en)/Abbildung(en)]`;
    }

    if (text || imageCount > 0) {
      pages.push(pageContent);
    }
  }

  onProgress?.({ current: totalPages, total: totalPages, phase: "done" });
  return pages.join("\n\n");
}
