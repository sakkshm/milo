import { GlobalWorkerOptions, getDocument } from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerSrc;

type Item = { str: string; transform: number[]; hasEOL: boolean };

// Sort text by page, then y descending, then x ascending so lines read top to bottom.
export async function extractPdfText(file: File): Promise<string> {
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = getDocument({ data });
  const pdf = await loadingTask.promise;
  const lines: string[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const items = content.items.filter((it) => "str" in it) as Item[];
    items.sort((a, b) =>
      Math.abs(a.transform[5] - b.transform[5]) > 2
        ? b.transform[5] - a.transform[5]
        : a.transform[4] - b.transform[4],
    );

    let line = "";
    let lastY: number | null = null;
    for (const item of items) {
      if (!item.str) continue;
      const y = item.transform[5];
      if (lastY !== null && Math.abs(y - lastY) > 3 && line) {
        lines.push(line.trim());
        line = "";
      }
      line += (line ? " " : "") + item.str;
      lastY = y;
      if (item.hasEOL) {
        lines.push(line.trim());
        line = "";
        lastY = null;
      }
    }
    if (line.trim()) lines.push(line.trim());
  }

  await loadingTask.destroy();
  return lines.join("\n");
}
