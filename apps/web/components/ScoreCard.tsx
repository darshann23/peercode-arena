"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cpu,
  HelpCircle,
  MessageSquarePlus,
  Sparkles,
  Zap,
} from "lucide-react";
import { AIScorecard } from "@/lib/types";
import { Badge, Card, Textarea } from "./ui/primitives";

export function ScoreCard({
  scorecard,
  provider,
}: {
  scorecard: AIScorecard;
  provider?: string;
}) {
  const [tipsExpanded, setTipsExpanded] = useState(true);
  const [openQuestionIdx, setOpenQuestionIdx] = useState<number | null>(0);
  const [draftAnswers, setDraftAnswers] = useState<Record<number, string>>({});

  const scoreColor =
    scorecard.overallScore >= 85
      ? "#10B981"
      : scorecard.overallScore >= 65
      ? "#F59E0B"
      : "#F43F5E";

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (scorecard.overallScore / 100) * circumference;

  return (
    <Card className="p-4 space-y-4 border-indigo-500/30 bg-slate-50/60 dark:bg-[#0F1629]">
      {/* Header with Animated Circular Score Gauge */}
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Structured AI Interview Scorecard
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {provider === "gemini"
              ? "Evaluated via Google Gemini Structured JSON"
              : "Evaluated via Code Complexity & Rubric Engine"}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <Badge variant="indigo">
              <Clock className="h-3 w-3" /> Time: {scorecard.timeComplexity}
            </Badge>
            <Badge variant="emerald">
              <Cpu className="h-3 w-3" /> Space: {scorecard.spaceComplexity}
            </Badge>
            <Badge variant="slate">Readability: {scorecard.readabilityScore}/10</Badge>
          </div>
        </div>

        {/* Animated Circular SVG Score Gauge */}
        <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
            <circle
              cx="40"
              cy="40"
              r={radius}
              stroke="#1e293b"
              strokeWidth="7"
              fill="transparent"
            />
            <motion.circle
              cx="40"
              cy="40"
              r={radius}
              stroke={scoreColor}
              strokeWidth="7"
              strokeLinecap="round"
              fill="transparent"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 0.9, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-bold font-mono text-slate-900 dark:text-white leading-none">
              {scorecard.overallScore}
            </span>
            <span className="text-[9px] font-mono text-slate-400">/ 100</span>
          </div>
        </div>
      </div>

      {/* Edge Cases */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-500 mb-2">
            <CheckCircle2 className="h-3.5 w-3.5" /> Edge Cases Covered
          </div>
          <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
            {scorecard.edgeCasesCovered.map((item, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-emerald-400">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-500 mb-2">
            <AlertCircle className="h-3.5 w-3.5" /> Missed Edge Cases
          </div>
          <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
            {scorecard.missedEdgeCases.length > 0 ? (
              scorecard.missedEdgeCases.map((item, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="text-amber-400">•</span>
                  <span>{item}</span>
                </li>
              ))
            ) : (
              <li className="text-slate-400">None detected</li>
            )}
          </ul>
        </div>
      </div>

      {/* Expandable Optimization Tips */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-[#0B0F19] overflow-hidden">
        <button
          type="button"
          onClick={() => setTipsExpanded((v) => !v)}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-indigo-400 hover:bg-slate-800/40"
        >
          <span className="flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5" /> Optimization Guidance ({scorecard.optimizationTips.length})
          </span>
          {tipsExpanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </button>
        {tipsExpanded && (
          <ul className="space-y-1.5 px-3 pb-3 text-xs text-slate-700 dark:text-slate-300">
            {scorecard.optimizationTips.map((tip, i) => (
              <li
                key={i}
                className="rounded-md bg-slate-100 dark:bg-slate-800/60 px-2.5 py-1.5"
              >
                {tip}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Interactive Follow-up Questions */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            <HelpCircle className="h-3.5 w-3.5" /> Interactive Follow-up Questions
          </div>
          <span className="text-[10px] text-slate-500">Click to practice answer</span>
        </div>

        <div className="space-y-2">
          {scorecard.followUpQuestions.map((q, i) => {
            const isOpen = openQuestionIdx === i;
            const hasDraft = (draftAnswers[i] || "").trim().length > 0;
            return (
              <div
                key={i}
                className="rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B0F19] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenQuestionIdx(isOpen ? null : i)}
                  className="w-full text-left p-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-800/40 flex items-start justify-between gap-2"
                >
                  <div>
                    <span className="font-mono text-indigo-400 mr-1.5">Q{i + 1}.</span>
                    {q}
                  </div>
                  <MessageSquarePlus
                    className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                      hasDraft ? "text-emerald-400" : "text-slate-500"
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-800 p-2.5 space-y-1.5 bg-slate-900/40">
                    <Textarea
                      rows={2}
                      placeholder="Draft your verbal explanation or trade-off notes here..."
                      value={draftAnswers[i] || ""}
                      onChange={(e) =>
                        setDraftAnswers((prev) => ({ ...prev, [i]: e.target.value }))
                      }
                      className="text-xs"
                    />
                    {hasDraft && (
                      <div className="text-[11px] text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Response notes saved locally
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
