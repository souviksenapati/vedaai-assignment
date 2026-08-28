'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import UploadZone from '@/components/UploadZone';
import LoadingScreen from '@/components/LoadingScreen';
import { UploadedFile } from '@/types';
import {
  ArrowLeft,
  HelpCircle,
  Bell,
  Sparkles,
  User,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';

export default function UploadPage() {
  const router = useRouter();
  const [questionPaper, setQuestionPaper] = useState<UploadedFile | null>(null);
  const [answerSheet, setAnswerSheet] = useState<UploadedFile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const bothUploaded = questionPaper !== null && answerSheet !== null;

  const handleStartMapping = async () => {
    if (!bothUploaded) return;
    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('questionPaper', questionPaper.file);
      formData.append('answerSheet', answerSheet.file);

      const response = await fetch('/api/process', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Processing failed');
      }

      const result = await response.json();

      // Store result and files in sessionStorage for the mapping page
      sessionStorage.setItem('processingResult', JSON.stringify(result));

      // Store the answer sheet file as a blob URL
      // Store answer sheet as base64 so it survives Next.js client-side navigation
      // Use chunked approach to avoid stack overflow on large files
      const answerBuffer = await answerSheet.file.arrayBuffer();
      const answerBytes = new Uint8Array(answerBuffer);
      let answerBase64 = '';
      const CHUNK = 8192;
      for (let i = 0; i < answerBytes.length; i += CHUNK) {
        answerBase64 += String.fromCharCode(...answerBytes.slice(i, i + CHUNK));
      }
      answerBase64 = btoa(answerBase64);
      sessionStorage.setItem('answerSheetBase64', answerBase64);
      sessionStorage.setItem('answerSheetFileName', answerSheet.file.name);
      sessionStorage.setItem('answerSheetFileType', answerSheet.file.type || 'image/jpeg');

      router.push('/mapping');



    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.');
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <div className="flex h-screen bg-gray-200 overflow-hidden">
      {/* Sidebar */}
      <div className="hidden md:flex flex-shrink-0">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          activeItem="exams"
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="flex items-center justify-between px-6 py-3 bg-transparent">
          <div className="flex items-center gap-3">
            <button className="text-gray-500 hover:text-gray-700 transition-colors" aria-label="Go back">
              <ArrowLeft size={18} />
            </button>
            <div className="flex items-center gap-1.5 text-sm text-gray-600">
              <span className="text-gray-400">📄</span>
              <span className="font-medium">Exams</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors" aria-label="Help">
              <HelpCircle size={18} />
            </button>
            <button className="relative w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors" aria-label="Notifications">
              <Bell size={18} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-orange-500 rounded-full" />
            </button>
            <button className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors" aria-label="AI assistant">
              <Sparkles size={18} />
            </button>
            <button className="flex items-center gap-2 text-sm text-gray-700 hover:text-gray-900 transition-colors">
              <div className="w-7 h-7 rounded-full bg-gray-300 flex items-center justify-center overflow-hidden">
                <User size={14} className="text-gray-600" />
              </div>
              <span className="font-medium hidden sm:block">Madhur Rastogi</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>

        {/* Main Upload Area */}
        <main className="flex-1 flex items-center justify-center p-6 overflow-auto">
          <div className="w-full max-w-2xl">
            {/* Card */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-5 md:p-8">
              {/* Heading */}
              <div className="text-center mb-6 md:mb-8">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                  Upload{' '}
                  <span style={{ color: '#f4622a' }}>
                    Question Paper &amp; Answer Sheets
                  </span>
                </h1>
                <p className="text-sm text-gray-500">Upload both files to get started</p>

                {/* Teacher avatar */}
                <div className="flex justify-center mt-6 mb-2">
                  <div
                    className="relative w-20 h-20 rounded-full flex items-center justify-center"
                    style={{
                      background: 'radial-gradient(circle, #fde8de 60%, #fbd5c5 100%)',
                      boxShadow: '0 0 0 6px #fde8de, 0 0 0 10px #fbd5c5',
                    }}
                  >
                    <span className="text-4xl select-none">👩‍🏫</span>

                    {/* Orbit dots */}
                    {[0, 72, 144, 216, 288].map((deg) => (
                      <div
                        key={deg}
                        className="absolute w-2.5 h-2.5 rounded-full bg-orange-500"
                        style={{
                          transform: `rotate(${deg}deg) translateX(42px)`,
                          opacity: 0.7 + (deg / 360) * 0.3,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Upload zones */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <UploadZone
                  id="upload-question-paper"
                  label="Question Paper"
                  file={questionPaper}
                  onFileChange={setQuestionPaper}
                />
                <UploadZone
                  id="upload-answer-sheet"
                  label="Answer Sheet"
                  file={answerSheet}
                  onFileChange={setAnswerSheet}
                />
              </div>

              {/* Error message */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                  {error}
                </div>
              )}

              {/* Start Mapping button */}
              <div className="flex flex-col items-center gap-3">
                <button
                  id="start-mapping-btn"
                  onClick={handleStartMapping}
                  disabled={!bothUploaded}
                  className={`
                    flex items-center gap-2 px-8 py-3 rounded-full font-semibold text-sm
                    transition-all duration-200
                    ${bothUploaded
                      ? 'bg-gray-900 text-white hover:bg-gray-800 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5'
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }
                  `}
                  aria-disabled={!bothUploaded}
                >
                  Start Mapping
                  <ArrowRight size={16} />
                </button>
                <p className="text-xs text-gray-400 text-center">
                  {bothUploaded
                    ? 'Ready! Click to start AI processing'
                    : "Once both files are uploaded, you'll be able to map answers with questions"}
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
