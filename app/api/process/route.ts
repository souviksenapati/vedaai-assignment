import { NextResponse } from 'next/server';
import { processAssessment } from '@/lib/gemini';
import { getPageCountFromBuffer, bufferToDataUrl } from '@/lib/pdfUtils';

// Route config for App Router — increase body size limit  
export const maxDuration = 120; // 2 min timeout for AI processing

async function fileToBase64(file: File): Promise<{ base64: string; mimeType: string; pageCount: number }> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const mimeType = file.type || 'application/pdf';

  let pageCount = 1;
  if (mimeType === 'application/pdf') {
    pageCount = getPageCountFromBuffer(buffer);
  }

  const base64 = buffer.toString('base64');
  return { base64, mimeType, pageCount };
}

export async function POST(request: Request) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Gemini API key not configured. Please add GEMINI_API_KEY to .env.local' },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const questionPaperFile = formData.get('questionPaper') as File | null;
    const answerSheetFile = formData.get('answerSheet') as File | null;

    if (!questionPaperFile || !answerSheetFile) {
      return NextResponse.json(
        { error: 'Both questionPaper and answerSheet files are required' },
        { status: 400 }
      );
    }

    // Validate file sizes (10MB limit)
    const MAX_SIZE = 10 * 1024 * 1024;
    if (questionPaperFile.size > MAX_SIZE || answerSheetFile.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File size exceeds 10MB limit' }, { status: 400 });
    }

    // Convert files to base64 FileData objects
    const [questionData, answerData] = await Promise.all([
      fileToBase64(questionPaperFile),
      fileToBase64(answerSheetFile),
    ]);

    // Process with Gemini AI (sends PDF/image directly — no canvas needed)
    const result = await processAssessment(questionData, answerData);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Processing error:', error);
    return NextResponse.json(
      { error: error.message || 'Processing failed. Please try again.' },
      { status: 500 }
    );
  }
}
