import { GoogleGenerativeAI, Part } from '@google/generative-ai';
import { ExtractedQuestion, AnswerMapping, ProcessingResult } from '@/types';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
// Use gemini-2.5-flash with thinking budget for higher accuracy on complex reasoning
const model = genAI.getGenerativeModel({
  model: 'gemini-2.5-flash',
  generationConfig: {
    temperature: 0.1, // Low temperature = more deterministic, accurate outputs
    topP: 0.9,
  } as any,
});

export interface FileData {
  base64: string;
  mimeType: string;
  pageCount: number;
}

function fileDataToPart(data: FileData): Part {
  return {
    inlineData: {
      mimeType: data.mimeType as any,
      data: data.base64,
    },
  };
}

export async function extractQuestions(questionPaper: FileData): Promise<ExtractedQuestion[]> {
  const filePart = fileDataToPart(questionPaper);

  const prompt = `You are an expert exam analyzer. Carefully examine this question paper and extract ALL questions.

EXTRACTION RULES (follow precisely):
1. Extract questions in EXACT printed order from top-to-bottom, left-to-right
2. Sub-parts MUST be separate entries:
   - "11 (a)", "11a", "11. a)" → id: "11a", number: "11a", subpart: "a"  
   - "11 (b)", "11b", "11. b)" → id: "11b", number: "11b", subpart: "b"
   - A parent "Q11" with labeled sub-parts should NOT be a separate entry — only the sub-parts
3. Preserve EXACT original question numbers (e.g., "Q1", "1", "i", "a")
4. Include the COMPLETE question text including all sub-clauses, diagrams descriptions, choices
5. Marks detection: Look for patterns like [2], (2M), [2 marks], (2 marks), /2
   - If marks are clearly shown, use that exact value
   - If not shown, estimate based on: short answer=1-2, explanation=3-4, essay/diagram=5+
6. Do NOT skip any question even if it seems trivial

Return ONLY a valid JSON array. No markdown fences, no explanation text:
[
  {
    "id": "1",
    "number": "1",
    "text": "Complete question text as printed",
    "maxMarks": 2
  },
  {
    "id": "11a",
    "number": "11a", 
    "subpart": "a",
    "text": "Complete sub-part question text",
    "maxMarks": 1
  }
]`;

  const result = await model.generateContent([prompt, filePart]);
  const text = result.response.text().trim();

  // Extract JSON — handle cases where model wraps in markdown
  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error('Could not parse questions from AI response');

  const questions = JSON.parse(jsonMatch[0]) as ExtractedQuestion[];

  // Validate and sanitize
  return questions.map((q, i) => ({
    id: String(q.id || i + 1),
    number: String(q.number || i + 1),
    subpart: q.subpart,
    text: String(q.text || '').trim(),
    maxMarks: Number(q.maxMarks) || 1,
  }));
}

export async function mapAnswers(
  questions: ExtractedQuestion[],
  answerSheet: FileData
): Promise<{ answers: AnswerMapping[]; summary: string; unmappedAnswers: string[] }> {
  const filePart = fileDataToPart(answerSheet);

  const questionsJson = JSON.stringify(
    questions.map((q) => ({ id: q.id, number: q.number, text: q.text, maxMarks: q.maxMarks })),
    null, 2
  );

  const isMultiPage = answerSheet.pageCount > 1;
  const pageContext = isMultiPage
    ? `This is a ${answerSheet.pageCount}-page answer sheet. Page numbers are 1-indexed.`
    : `This is a single-page answer sheet (page 1).`;

  const prompt = `You are an expert examiner analyzing a student's handwritten answer sheet.

${pageContext}

Questions to locate and grade:
${questionsJson}

INSTRUCTIONS:

**STEP 1 — LOCATE each answer:**
- Scan the entire answer sheet for each question's answer
- Students may answer OUT OF ORDER — search by question labels (Q1, Q2, "Answer 1:", etc.)
- For each question, find the written response even if not labeled
- If truly no response exists, mark as "unanswered"

**STEP 2 — BOUNDING BOX (critical for highlighting):**
The bounding box defines the rectangular region of the answer on the page.
Use PERCENTAGE coordinates (0-100) of the PAGE dimensions:
- x: horizontal start (left edge of answer text, as % of page width)
- y: vertical start (top edge of answer, as % of page height)
- width: horizontal span (as % of page width)  
- height: vertical span (as % of page height)

BOUNDING BOX RULES:
- Include ALL answer content: text, formulas, diagrams, underlines
- Add ~2% padding on each side for clean highlighting
- For full-width text: x≈3, width≈94
- For ruled notebook: each line ≈ 3-4% of page height
- Multiple lines of text: height = number_of_lines × ~4%
- If answer label like "Q1." is at y=10%, and answer ends 3 lines later, height ≈ 12%
- NEVER use 0 height or 0 width for answered questions
- Be PRECISE — tight boxes score better than vague large boxes

**STEP 3 — GRADING:**
Grade each answer based on:
- Factual correctness (primary criterion)
- Completeness (did they answer all parts?)
- Clarity (for diagram/explain questions)

Score rules:
- Full marks: Answer is correct and complete
- Partial marks: Partially correct or incomplete
- Zero: Wrong, irrelevant, or unanswered
- Round to nearest 0.5

**STEP 4 — FEEDBACK:**
Write specific, constructive 1-2 sentence feedback explaining the score.
Good feedback: "Correct identification of arteries. The additional detail about the aorta shows strong understanding."
Bad feedback: "Good answer." or "Wrong."

**EDGE CASES:**
- If an answer doesn't match any question → add to unmappedAnswers list
- If a question spans multiple pages → use additionalPages array
- Partial answers (started but incomplete) → status: "partial"

Return ONLY valid JSON, no markdown, no extra text:
{
  "answers": [
    {
      "questionId": "1",
      "answerText": "exact text of what student wrote",
      "pageNumber": 1,
      "boundingBox": {"x": 3, "y": 8.5, "width": 94, "height": 12},
      "additionalPages": [],
      "score": 2,
      "maxScore": 2,
      "aiFeedback": "Specific feedback about this answer.",
      "status": "answered"
    },
    {
      "questionId": "4",
      "answerText": "",
      "pageNumber": 1,
      "boundingBox": null,
      "additionalPages": [],
      "score": 0,
      "maxScore": 4,
      "aiFeedback": "This question was not attempted. The flow of blood through the heart involves four chambers: right atrium → right ventricle → lungs → left atrium → left ventricle → body.",
      "status": "unanswered"
    }
  ],
  "summary": "Overall performance summary: what the student demonstrated, strengths, areas to improve, final score context.",
  "unmappedAnswers": []
}`;

  const result = await model.generateContent([prompt, filePart]);
  const text = result.response.text().trim();

  // Robust JSON extraction
  let jsonStr = text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) jsonStr = jsonMatch[0];

  const parsed = JSON.parse(jsonStr);

  const rawAnswers: AnswerMapping[] = (parsed.answers || []).map((a: any) => ({
    questionId: String(a.questionId || ''),
    answerText: String(a.answerText || ''),
    pageNumber: Number(a.pageNumber) || 1,
    boundingBox: a.boundingBox ? {
      x: Math.max(0, Math.min(100, Number(a.boundingBox.x) || 0)),
      y: Math.max(0, Math.min(100, Number(a.boundingBox.y) || 0)),
      width: Math.max(1, Math.min(100, Number(a.boundingBox.width) || 10)),
      height: Math.max(1, Math.min(100, Number(a.boundingBox.height) || 5)),
    } : null,
    additionalPages: Array.isArray(a.additionalPages) ? a.additionalPages : [],
    score: Math.max(0, Number(a.score) || 0),
    maxScore: Math.max(0, Number(a.maxScore) || 0),
    aiFeedback: String(a.aiFeedback || ''),
    status: (['answered', 'unanswered', 'partial'].includes(a.status) ? a.status : 'unanswered') as any,
  }));

  // Ensure every question has an answer entry (fill in unanswered if AI missed any)
  const answeredIds = new Set(rawAnswers.map((a) => a.questionId));
  for (const q of questions) {
    if (!answeredIds.has(q.id)) {
      rawAnswers.push({
        questionId: q.id,
        answerText: '',
        pageNumber: 1,
        boundingBox: null,
        additionalPages: [],
        score: 0,
        maxScore: q.maxMarks,
        aiFeedback: 'This question was not answered.',
        status: 'unanswered',
      });
    }
  }

  return {
    answers: rawAnswers,
    summary: String(parsed.summary || ''),
    unmappedAnswers: Array.isArray(parsed.unmappedAnswers) ? parsed.unmappedAnswers : [],
  };
}

export async function processAssessment(
  questionPaper: FileData,
  answerSheet: FileData
): Promise<ProcessingResult> {
  // Step 1: Extract questions from question paper
  const questions = await extractQuestions(questionPaper);

  // Step 2: Map answers + grade (pass both files in one call for better cross-reference)
  const { answers, summary, unmappedAnswers } = await mapAnswers(questions, answerSheet);

  // Calculate scores
  const overallScore = answers.reduce((sum, a) => sum + (a.score || 0), 0);
  const overallMaxScore = questions.reduce((sum, q) => sum + (q.maxMarks || 0), 0);

  return {
    questions,
    answers,
    answerSheetPageCount: answerSheet.pageCount,
    questionPaperPageCount: questionPaper.pageCount,
    overallScore,
    overallMaxScore,
    summary,
    unmappedAnswers,
  };
}
