'use client';

import { ExtractedQuestion, AnswerMapping } from '@/types';
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface QuestionPanelProps {
  questions: ExtractedQuestion[];
  answers: AnswerMapping[];
  selectedQuestionId: string | null;
  onSelectQuestion: (id: string) => void;
  overallScore: number;
  overallMaxScore: number;
  summary?: string;
  unmappedAnswers?: string[];
}

function ScoreBadge({ score, max }: { score: number; max: number }) {
  const fraction = max > 0 ? score / max : 0;
  if (fraction === 0) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold score-zero">
        {score}/{max}
      </span>
    );
  }
  if (fraction < 1) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold score-partial">
        {score}/{max}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold score-full">
      {score}/{max}
    </span>
  );
}

interface QuestionCardProps {
  question: ExtractedQuestion;
  answer: AnswerMapping | undefined;
  isSelected: boolean;
  onSelect: () => void;
  index: number;
  forceExpand: boolean;
}

function QuestionCard({ question, answer, isSelected, onSelect, index, forceExpand }: QuestionCardProps) {
  const [localExpanded, setLocalExpanded] = useState(false);
  const expanded = forceExpand || localExpanded;

  const score = answer?.score ?? 0;
  const maxScore = answer?.maxScore ?? question.maxMarks ?? 0;
  const hasFeedback = !!(answer?.aiFeedback && answer.aiFeedback.length > 0);
  const isUnanswered = !answer || answer.status === 'unanswered';
  const isPartial = answer?.status === 'partial';

  return (
    <div
      className={`rounded-xl border bg-white transition-all duration-200 overflow-hidden ${
        isSelected
          ? 'border-orange-400 shadow-sm'
          : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      {/* Card row */}
      <div
        className={`flex items-start gap-3 p-3 cursor-pointer select-none ${
          isSelected ? 'bg-orange-50/30' : ''
        }`}
        onClick={onSelect}
        id={`question-card-${question.id}`}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onSelect()}
        aria-selected={isSelected}
      >
        {/* Number badge — dark circle (Figma style), orange when selected */}
        <div
          className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold mt-0.5 transition-colors ${
            isSelected
              ? 'bg-orange-500 text-white'
              : 'bg-gray-800 text-white'
          }`}
        >
          {question.number}
        </div>

        {/* Question text */}
        <div className="flex-1 min-w-0">
          <p className={`text-xs leading-relaxed text-gray-800 ${expanded ? '' : 'line-clamp-2'}`}>
            {question.text}
          </p>
          {isUnanswered && (
            <span className="inline-block mt-1 text-xs text-red-500 font-medium">Not answered</span>
          )}
          {isPartial && !isUnanswered && (
            <span className="inline-block mt-1 text-xs text-amber-600 font-medium">Partial</span>
          )}
        </div>

        {/* Score + expand chevron */}
        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
          <ScoreBadge score={score} max={maxScore} />
          {hasFeedback && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setLocalExpanded(!localExpanded);
              }}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label={localExpanded ? 'Collapse' : 'Expand'}
            >
              {localExpanded || forceExpand ? (
                <ChevronUp size={14} />
              ) : (
                <ChevronDown size={14} />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Expanded AI Feedback — matches Figma: orange-bordered card */}
      {expanded && hasFeedback && (
        <div
          className="px-3 pb-3 space-y-2 animate-fade-in-up"
          onClick={(e) => e.stopPropagation()}
        >
          {/* AI Feedback box */}
          <div
            className="rounded-lg p-3 text-xs"
            style={{
              background: '#fffbf9',
              borderLeft: '3px solid #f4622a',
              border: '1px solid #fde8de',
              borderLeftWidth: '3px',
              borderLeftColor: '#f4622a',
            }}
          >
            <p className="font-semibold text-orange-700 mb-1 text-xs">AI Feedback</p>
            <p className="text-gray-700 leading-relaxed">{answer?.aiFeedback}</p>
          </div>

          {/* Student's answer */}
          {answer?.answerText && (
            <div className="rounded-lg p-2.5 bg-gray-50 border border-gray-100 text-xs">
              <p className="font-medium text-gray-500 mb-0.5">Student wrote:</p>
              <p className="text-gray-700 italic leading-relaxed">"{answer.answerText}"</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function QuestionPanel({
  questions,
  answers,
  selectedQuestionId,
  onSelectQuestion,
  overallScore,
  overallMaxScore,
  summary,
  unmappedAnswers,
}: QuestionPanelProps) {
  const [expandAll, setExpandAll] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  const getAnswer = (questionId: string) =>
    answers.find((a) => a.questionId === questionId);

  const answeredCount = answers.filter((a) => a.status !== 'unanswered').length;
  const unansweredCount = answers.filter((a) => a.status === 'unanswered').length;
  const percentage = overallMaxScore > 0 ? Math.round((overallScore / overallMaxScore) * 100) : 0;

  const progressColor =
    percentage >= 75 ? '#22c55e' : percentage >= 50 ? '#f59e0b' : '#ef4444';
  const scoreTextColor =
    percentage >= 75 ? 'text-green-700' : percentage >= 50 ? 'text-amber-700' : 'text-red-600';
  const scoreBg =
    percentage >= 75
      ? 'bg-green-50 border-green-200'
      : percentage >= 50
      ? 'bg-amber-50 border-amber-200'
      : 'bg-red-50 border-red-200';

  return (
    <div className="flex flex-col h-full bg-white border-r border-gray-200 overflow-hidden">
      {/* ── Header ── */}
      <div className="flex-shrink-0 border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">
              Extracted Questions{' '}
              <span className="text-gray-400 font-normal text-xs">({questions.length})</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Overall:{' '}
              <span className="font-bold text-gray-900">{overallScore}/{overallMaxScore}</span>
              <span className={`ml-1 font-semibold ${scoreTextColor}`}>({percentage}%)</span>
            </p>
          </div>
          <button
            onClick={() => setExpandAll(!expandAll)}
            className="text-xs text-orange-600 hover:text-orange-700 font-medium transition-colors"
          >
            {expandAll ? 'Collapse All' : 'Expand All'}
          </button>
        </div>

        {/* Stats row */}
        <div className="px-4 pb-3 grid grid-cols-3 gap-2">
          <div className={`rounded-lg px-2 py-2 border text-center ${scoreBg}`}>
            <p className={`text-sm font-bold ${scoreTextColor}`}>{overallScore}</p>
            <p className="text-xs text-gray-500 leading-none mt-0.5">Score</p>
          </div>
          <div className="rounded-lg px-2 py-2 border border-green-200 bg-green-50 text-center">
            <p className="text-sm font-bold text-green-700">{answeredCount}</p>
            <p className="text-xs text-gray-500 leading-none mt-0.5">Answered</p>
          </div>
          <div className="rounded-lg px-2 py-2 border border-red-200 bg-red-50 text-center">
            <p className="text-sm font-bold text-red-600">{unansweredCount}</p>
            <p className="text-xs text-gray-500 leading-none mt-0.5">Skipped</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="px-4 pb-3">
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${percentage}%`, background: progressColor }}
            />
          </div>
        </div>

        {/* AI Summary accordion */}
        {summary && (
          <div className="px-4 pb-3">
            <button
              onClick={() => setShowSummary(!showSummary)}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border transition-colors"
              style={{
                background: showSummary ? '#fff7f4' : '#fff9f7',
                borderColor: '#fde8de',
              }}
            >
              <div className="flex items-center gap-2">
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                  <path d="M8 1l1.5 5H15l-4.5 3.5L12 15 8 11.5 4 15l1.5-5.5L1 6h5.5L8 1z" fill="#f4622a"/>
                </svg>
                <span className="text-xs font-semibold text-orange-700">AI Overall Summary</span>
              </div>
              {showSummary ? (
                <ChevronUp size={13} className="text-orange-500" />
              ) : (
                <ChevronDown size={13} className="text-orange-500" />
              )}
            </button>
            {showSummary && (
              <div className="mt-1.5 p-2.5 bg-white border border-orange-100 rounded-lg text-xs text-gray-700 leading-relaxed animate-fade-in-up">
                {summary}
              </div>
            )}
          </div>
        )}

        {/* Unmapped answers warning */}
        {unmappedAnswers && unmappedAnswers.length > 0 && (
          <div className="px-4 pb-3">
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-xs font-semibold text-amber-700 mb-1">
                ⚠ Unmatched content ({unmappedAnswers.length})
              </p>
              {unmappedAnswers.slice(0, 3).map((u, i) => (
                <p key={i} className="text-xs text-amber-700 truncate">• {u}</p>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Question list ── */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {questions.map((q, index) => {
          const answer = getAnswer(q.id);
          return (
            <QuestionCard
              key={q.id}
              question={q}
              answer={answer}
              isSelected={selectedQuestionId === q.id}
              onSelect={() => onSelectQuestion(q.id)}
              index={index}
              forceExpand={expandAll}
            />
          );
        })}

        {questions.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-sm">No questions extracted</p>
          </div>
        )}
      </div>
    </div>
  );
}
