# VedaAI — AI Assessment Extraction & Answer Mapping

A full-stack Next.js web application that uses Google Gemini AI to extract questions from a question paper and map student answers on their answer sheet with visual highlighting.

## Features

- 📤 Upload question paper and answer sheet (PDF or images, up to 10MB)
- 🤖 AI-powered question extraction (handles sub-parts like 11a, 11b)
- 🗺️ Answer mapping with bounding-box highlighting
- 📊 Automatic grading with scores per question
- 💬 AI feedback per question
- ⚡ Out-of-order answer detection
- ❌ Unanswered question tracking
- 📱 Fully responsive (desktop + mobile)

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React, Tailwind CSS v4
- **AI**: Google Gemini 1.5 Flash (free tier) — natively supports PDF input
- **PDF Rendering**: pdf.js (browser-side)
- **Icons**: Lucide React

## Setup

### 1. Get a Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Click "Get API key" → Create API key
3. Copy your key

### 2. Configure Environment

Create or edit `.env.local` in the project root:
```
GEMINI_API_KEY=your_key_here
```

### 3. Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Usage

1. **Upload**: Click or drag-and-drop your question paper PDF and answer sheet PDF
2. **Process**: Click "Start Mapping" — AI extracts all questions and maps answers (~20-60 seconds)
3. **Review**: 
   - Left panel: all extracted questions with AI scores
   - Right panel: answer sheet with color-coded highlights
   - Click any question → highlights and scrolls to the answer region
   - Click "expand" on a question → see AI feedback

## Deployment (Vercel)

```bash
npm install -g vercel
vercel --prod
```

Set the `GEMINI_API_KEY` environment variable in your Vercel project settings.

## AI Model

**Google Gemini 1.5 Flash** — chosen because:
- Free tier: 15 RPM, 1M tokens/day
- Natively supports PDF files (no preprocessing needed)
- Multimodal: understands handwritten text in images
- Returns structured JSON for reliable parsing

## Approach

1. **Upload** → Files sent to `/api/process` as FormData
2. **Extract Questions** → Gemini analyzes the question paper PDF, returns structured JSON with question text, numbering, and estimated marks
3. **Map Answers** → Gemini analyzes the answer sheet PDF against the extracted questions, returns per-question bounding boxes (as % of page dimensions), scores, and feedback
4. **Render** → pdf.js renders the answer sheet in the browser; highlight overlays are positioned using the bounding box percentages

## Edge Cases Handled

- Questions answered out of order
- Unanswered questions (marked with red score badge and "Not answered" label)
- Multi-page answers (additionalPages array)
- Sub-part questions (11a, 11b treated as separate entries)
- Answers not matching any question (tracked in unmappedAnswers)

## Assumptions

- The Gemini API bounding boxes are approximate — PDF.js renders at 1.5x scale for clarity
- The AI may occasionally misidentify answer regions for very dense or messy handwriting
- Files must be under 10MB each (Gemini inline data limit)
- No authentication or database — all data is in-memory per session
