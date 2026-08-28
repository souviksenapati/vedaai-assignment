export interface ExtractedQuestion {
  id: string;
  number: string;       // e.g. "1", "11", "11a", "11b"
  subpart?: string;     // e.g. "a", "b"
  text: string;
  maxMarks: number;
}

export interface AnswerMapping {
  questionId: string;
  answerText: string;
  pageNumber: number;       // 1-indexed
  boundingBox: {
    x: number;      // % of page width (0–100)
    y: number;      // % of page height (0–100)
    width: number;  // % of page width
    height: number; // % of page height
  } | null;
  additionalPages?: {
    pageNumber: number;
    boundingBox: BoundingBox | null;
  }[];
  score: number;
  maxScore: number;
  aiFeedback: string;
  status: 'answered' | 'unanswered' | 'partial';
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ProcessingResult {
  questions: ExtractedQuestion[];
  answers: AnswerMapping[];
  answerSheetPageCount: number;
  questionPaperPageCount: number;
  overallScore: number;
  overallMaxScore: number;
  summary: string;
  unmappedAnswers?: string[];
}

export interface UploadedFile {
  file: File;
  pageCount?: number;
  preview?: string;
}
