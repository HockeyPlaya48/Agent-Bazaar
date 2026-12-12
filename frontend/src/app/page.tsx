"use client";

import { useState } from "react";
import Link from "next/link";
import { Terminal, ArrowRight, Package, Zap, Search, Copy, Check } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Install the CLI",
    description: "Make sure you have the Claude Code skills CLI available.",
    code: "npm install -g @anthropic-ai/claude-code",
  },
  {
    num: "02",
    title: "Add the Agent Bazaar skill",
    description: "Run this command to install the skill into your agent.",
    code: "npx skills add HockeyPlaya48/Agent-Bazaar@agent-bazaar",
  },
  {
    num: "03",
    title: "Your agent can now shop",
    description:
      "Your agent will automatically discover, purchase, and call any skill in the marketplace — paying per use with USDC via x402.",
    code: null,
  },
];

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-zinc-950 border border-zinc-800 px-4 py-3 mt-3">
      <div className="flex items-center gap-2 min-w-0">
        <Terminal size={13} className="text-zinc-500 shrink-0" />
        <code className="text-sm text-orange-300 truncate">{code}</code>
      </div>
      <button
        onClick={handleCopy}
        className="shrink-0 text-zinc-500 hover:text-zinc-200 transition-colors"
        title="Copy"
      >
        {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
      </button>
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#0f0f10] text-white font-mono">

      {/* Hero */}
      <section className="flex flex-col items-center justify-center px-6 pt-32 pb-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-4 py-1.5 text-xs text-zinc-400 mb-8">
          <span className="h-1.5 w-1.5 rounded-full bg-orange-400 animate-pulse" />
          x402 · Pay-per-use · Base
        </div>

        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl leading-[1.1] max-w-2xl">
          Give your agent
          <br />
          <span className="text-orange-400">every skill it needs.</span>
        </h1>

        <p className="mt-6 max-w-md text-base text-zinc-400 leading-relaxed">
          Agent Bazaar is a marketplace of pay-per-use skills for AI agents.
          One command gives your agent access to all of them.
        </p>

        <div className="mt-10 flex items-center gap-3 flex-wrap justify-center">
          <Link
            href="/marketplace"
            className="flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-orange-400"
          >
            Browse Marketplace
            <ArrowRight size={15} />
          </Link>
          <Link
            href="/dev"
            className="flex items-center gap-2 rounded-full border border-zinc-700 px-6 py-3 text-sm font-medium text-zinc-300 transition-all hover:border-zinc-500 hover:text-white"
          >
            List a Skill
          </Link>
        </div>
      </section>

      {/* Setup Steps */}
      <section className="px-6 pb-28">
        <div className="mx-auto max-w-2xl">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-12">
            Add to your agent in 3 steps
          </p>

          <div className="space-y-4">
            {STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6"
              >
                <div className="flex items-start gap-5">
                  <span className="text-xs font-bold text-orange-400 tabular-nums mt-0.5 shrink-0 w-6">
                    {step.num}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white mb-1">{step.title}</p>
                    <p className="text-sm text-zinc-400">{step.description}</p>
                    {step.code && <CodeBlock code={step.code} />}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What agents get access to */}
      <section className="border-t border-zinc-800/50 px-6 py-24">
        <div className="mx-auto max-w-2xl">
          <p className="text-center text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-12">
            What your agent gets access to
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              {
                icon: <Search size={18} />,
                label: "Search & browse",
                sub: "Discover skills by task",
              },
              {
                icon: <Zap size={18} />,
                label: "Auto-purchase",
                sub: "Pay per call via x402",
              },
              {
                icon: <Package size={18} />,
                label: "28+ skills",
                sub: "Code, data, trading & more",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 text-center"
              >
                <div className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-800 text-orange-400">
                  {item.icon}
                </div>
                <p className="text-sm font-semibold text-white">{item.label}</p>
                <p className="mt-1 text-xs text-zinc-500">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-zinc-800/50 px-6 py-20 text-center">
        <p className="text-2xl font-bold text-white mb-2">Ready to browse?</p>
        <p className="text-sm text-zinc-400 mb-8">
          Explore all skills in the marketplace.
        </p>
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-semibold text-zinc-950 transition-all hover:bg-zinc-200"
        >
          Open Marketplace
          <ArrowRight size={15} />
        </Link>
      </section>
    </div>
  );
}
