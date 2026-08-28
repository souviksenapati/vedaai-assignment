'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import QuestionPanel from '@/components/QuestionPanel';
import AnswerSheetViewer, { AnswerSheetViewerRef } from '@/components/AnswerSheetViewer';
import { ProcessingResult } from '@/types';
import {
  ArrowLeft,
  HelpCircle,
  Bell,
  Sparkles,
  User,
  ChevronDown,
  FileQuestion,
  FileText,
} from 'lucide-react';

type MobileTab = 'questions' | 'answer-sheet';

export default function MappingPage() {
  const router = useRouter();
  const [result, setResult] = useState<ProcessingResult | null>(null);
  const [answerSheetFile, setAnswerSheetFile] = useState<File | null>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('questions');

  const viewerRef = useRef<AnswerSheetViewerRef>(null);

  // Load stored result + answer sheet from sessionStorage
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('processingResult');
      const base64 = sessionStorage.getItem('answerSheetBase64');
      const fileName = sessionStorage.getItem('answerSheetFileName') || 'answer_sheet.jpg';
      const fileType = sessionStorage.getItem('answerSheetFileType') || 'image/jpeg';

      if (!stored) {
        router.push('/');
        return;
      }

      setResult(JSON.parse(stored));

      if (base64) {
        try {
          const byteString = atob(base64);
          const bytes = new Uint8Array(byteString.length);
          for (let i = 0; i < byteString.length; i++) {
            bytes[i] = byteString.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: fileType });
          setAnswerSheetFile(new File([blob], fileName, { type: fileType }));
        } catch {
          // silently fail — viewer shows "not loaded" state
        }
      }
    } catch {
      router.push('/');
    }
  }, [router]);

  // Auto-select first question
  useEffect(() => {
    if (result?.questions.length && !selectedQuestionId) {
      setSelectedQuestionId(result.questions[0].id);
    }
  }, [result, selectedQuestionId]);

  // Select question → scroll viewer
  const handleSelectQuestion = useCallback(
    (questionId: string) => {
      setSelectedQuestionId(questionId);
      const answer = result?.answers.find((a) => a.questionId === questionId);
      if (answer && viewerRef.current) {
        viewerRef.current.scrollToAnswer(answer);
      }
      setMobileTab('answer-sheet');
    },
    [result]
  );

  const handleStartOver = () => {
    sessionStorage.clear();
    router.push('/');
  };

  if (!result) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading results...</p>
        </div>
      </div>
    );
  }

  const percentage =
    result.overallMaxScore > 0
      ? Math.round((result.overallScore / result.overallMaxScore) * 100)
      : 0;

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#e8e8e8' }}>
      {/* ── Sidebar ── */}
      <div className="hidden md:flex flex-shrink-0">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          activeItem="exams"
        />
      </div>

      {/* ── Main layout ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── Top bar — matches Figma exactly ── */}
        <header className="flex items-center justify-between px-4 md:px-5 py-2.5 bg-white border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={handleStartOver}
              className="text-gray-500 hover:text-gray-700 transition-colors"
              aria-label="Go back"
            >
              <ArrowLeft size={17} />
            </button>

            {/* Breadcrumb */}
            <div className="flex items-center gap-1.5 text-sm text-gray-600">
              <span className="text-base leading-none">📄</span>
              <span className="font-medium hidden sm:block">Exams</span>
            </div>

            {/* Score badge — Figma shows this in the header */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full"
              style={{ background: '#fff3ee', border: '1px solid #fde8de' }}>
              <span className="text-xs font-bold" style={{ color: '#f4622a' }}>
                Score: {result.overallScore}/{result.overallMaxScore}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors" aria-label="Help">
              <HelpCircle size={16} />
            </button>
            <button className="relative w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors" aria-label="Notifications">
              <Bell size={16} />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-orange-500 rounded-full" />
            </button>
            <button className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors" aria-label="AI">
              <Sparkles size={16} />
            </button>
            <button className="flex items-center gap-1.5 ml-1">
              <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                <User size={13} className="text-gray-600" />
              </div>
              <span className="text-xs font-medium text-gray-700 hidden lg:block">Madhur Rastogi</span>
              <ChevronDown size={12} className="text-gray-500" />
            </button>
          </div>
        </header>

        {/* ── Mobile tab bar ── */}
        <div className="md:hidden flex border-b border-gray-200 bg-white flex-shrink-0">
          <button
            id="tab-questions"
            onClick={() => setMobileTab('questions')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium border-b-2 transition-colors ${
              mobileTab === 'questions'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-gray-500'
            }`}
          >
            <FileQuestion size={15} />
            Questions
          </button>
          <button
            id="tab-answer-sheet"
            onClick={() => setMobileTab('answer-sheet')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium border-b-2 transition-colors ${
              mobileTab === 'answer-sheet'
                ? 'border-orange-500 text-orange-600'
                : 'border-transparent text-gray-500'
            }`}
          >
            <FileText size={15} />
            Answer Sheet
          </button>
        </div>

        {/* ── Content area ── */}
        <div className="flex-1 flex overflow-hidden">

          {/* Left: Question Panel */}
          <div
            className={`
              w-full md:w-[340px] lg:w-[380px] flex-shrink-0 overflow-hidden
              ${mobileTab === 'questions' ? 'flex' : 'hidden'} md:flex
            `}
          >
            <div className="w-full h-full overflow-hidden">
              <QuestionPanel
                questions={result.questions}
                answers={result.answers}
                selectedQuestionId={selectedQuestionId}
                onSelectQuestion={handleSelectQuestion}
                overallScore={result.overallScore}
                overallMaxScore={result.overallMaxScore}
                summary={result.summary}
                unmappedAnswers={result.unmappedAnswers}
              />
            </div>
          </div>

          {/* Divider */}
          <div className="hidden md:block w-px bg-gray-200 flex-shrink-0" />

          {/* Right: Answer Sheet Viewer */}
          <div
            className={`
              flex-1 min-w-0 overflow-hidden
              ${mobileTab === 'answer-sheet' ? 'flex' : 'hidden'} md:flex
            `}
          >
            <div className="w-full h-full">
              <AnswerSheetViewer
                ref={viewerRef}
                answerSheetFile={answerSheetFile}
                answers={result.answers}
                selectedQuestionId={selectedQuestionId}
                pageCount={result.answerSheetPageCount}
                onHighlightClick={handleSelectQuestion}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
