"use client";

import { useState, type FormEvent } from "react";
import type { ScenarioInputs } from "../../types/borrowing";

type Evidence = {
  label: string;
  changes: Partial<ScenarioInputs>;
  lenders: {
    lenderName: string;
    baseline: number;
    revised: number;
    difference: number;
    limitApplied: "servicing" | "dti";
    monthlyRepayment: number;
    expensesUsed: number;
    monthlySurplus: number;
    servicingLimit: number;
    dtiLimit: number;
  }[];
};
type Reply = { question: string; answer: string; evidence: Evidence[] };

const money = (value: number, cents = false) =>
  new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    minimumFractionDigits: cents ? 2 : 0,
    maximumFractionDigits: cents ? 2 : 0,
  }).format(value);

export function ChatPanel({
  inputs,
  dirty,
}: {
  inputs: ScenarioInputs;
  dirty: boolean;
}) {
  const [question, setQuestion] = useState("");
  const [replies, setReplies] = useState<Reply[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || dirty || question.trim().length < 3) return;
    const asked = question.trim();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"}/chat`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: asked, inputs }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(
          typeof data?.message === "string"
            ? data.message
            : "AI chat is unavailable. The calculator still works.",
        );
      setReplies((current) => [
        ...current,
        { question: asked, answer: data.answer, evidence: data.evidence },
      ]);
      setQuestion("");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "AI chat is unavailable. The calculator still works.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="rounded-3xl border border-line bg-white p-5 shadow-card"
      aria-label="Ask about this scenario"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e2f4ee] text-accent">
          ✦
        </span>
        <h2 className="font-bold">Ask about this scenario</h2>
      </div>
      <p className="mt-2 text-sm leading-5 text-muted">
        Ask why lenders differ or test a change. Figures come from the
        calculator.
      </p>
      <div className="mt-4 space-y-2">
        {[
          "Why can they borrow more from Lender C?",
          "What if the credit card limit dropped to $5,000?",
        ].map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setQuestion(example)}
            className="block w-full rounded-xl border border-line px-3 py-2 text-left text-xs text-muted hover:border-accent hover:text-ink"
          >
            {example}
          </button>
        ))}
      </div>
      {replies.length > 0 && (
        <div
          className="mt-5 max-h-[550px] space-y-5 overflow-y-auto border-t border-line pt-5"
          aria-live="polite"
        >
          {replies.map((reply, index) => (
            <div key={index} className="space-y-3">
              <p className="rounded-xl bg-canvas p-3 text-sm font-semibold">
                {reply.question}
              </p>
              <p className="text-sm leading-6">{reply.answer}</p>
              {reply.evidence.map((item, itemIndex) => (
                <div
                  key={itemIndex}
                  className="rounded-xl border border-[#cce9df] bg-[#f6fbf8] p-3"
                >
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-accent">
                    Verified: {item.label}
                  </p>
                  <div className="space-y-2">
                    {item.lenders.map((lender) => (
                      <div
                        key={lender.lenderName}
                        className="border-t border-line pt-2 text-xs first:border-t-0 first:pt-0"
                      >
                        <div className="flex justify-between gap-2">
                          <strong>{lender.lenderName}</strong>
                          <strong>{money(lender.revised)}</strong>
                        </div>
                        <p className="mt-1 text-muted">
                          {lender.limitApplied === "dti" ? "DTI" : "Servicing"}{" "}
                          limit · {money(lender.monthlyRepayment, true)}/mo
                        </p>
                        {Object.keys(item.changes).length > 0 && (
                          <p className="mt-1 text-muted">
                            Change: {lender.difference >= 0 ? "+" : ""}
                            {money(lender.difference)} from{" "}
                            {money(lender.baseline)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      <form onSubmit={ask} className="mt-5">
        <label className="sr-only" htmlFor="chat-question">
          Question
        </label>
        <textarea
          id="chat-question"
          value={question}
          maxLength={500}
          rows={3}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask a question about these results…"
          disabled={dirty || busy}
          className="w-full resize-none rounded-xl border border-line p-3 text-sm disabled:bg-canvas"
        />
        {dirty && (
          <p className="mt-1 text-xs text-muted">
            Recalculate after editing inputs to ask about the updated scenario.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-2 text-xs text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || dirty || question.trim().length < 3}
          className="mt-3 w-full rounded-xl bg-ink px-4 py-2.5 text-sm font-bold text-white hover:bg-[#2b4754] disabled:opacity-50"
        >
          {busy ? "Checking…" : "Ask assistant →"}
        </button>
      </form>
    </section>
  );
}
