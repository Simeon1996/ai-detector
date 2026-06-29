import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const name = file.name.toLowerCase();
    let text = "";

    if (
      name.endsWith(".txt") ||
      name.endsWith(".md") ||
      name.endsWith(".mdx") ||
      name.endsWith(".csv") ||
      name.endsWith(".json")
    ) {
      text = await file.text();
    } else if (name.endsWith(".html") || name.endsWith(".htm")) {
      const html = await file.text();
      text = html
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s{2,}/g, " ")
        .trim();
    } else if (name.endsWith(".pdf")) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      // getText() internally calls load(); result has a .text string property
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result: any = await parser.getText();
      text = typeof result.text === "string" ? result.text : String(result);
    } else if (name.endsWith(".docx") || name.endsWith(".doc")) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
    } else {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Please upload TXT, MD, PDF, DOCX, or HTML files.",
        },
        { status: 400 }
      );
    }

    text = text.replace(/\s{2,}/g, " ").trim();

    if (text.length < 50) {
      return NextResponse.json(
        { error: "Could not extract enough text from this file." },
        { status: 400 }
      );
    }

    return NextResponse.json({ text: text.slice(0, 10000) });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("File extraction error:", message);
    return NextResponse.json(
      { error: "Failed to process the file. Please try a different format." },
      { status: 500 }
    );
  }
}
