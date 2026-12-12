import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const SKILL_CONFIG = {
  priceUsd: 0.08,
  payTo: "0xAa41DE518042eB5801081fA6580cFb7326162fe8",
  networks: ["base"],
  tokens: ["USDC"],
  capabilityId: "seo-competitor-analysis",
  description: "SEO & competitor analysis — Google ranking power, top competitors, SERP insights",
};

function getSupabase() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
}

export async function GET() {
  return NextResponse.json({ status: 402, message: "Payment required.", payment: SKILL_CONFIG }, { status: 402 });
}

export async function POST(request: Request) {
  const start = Date.now();
  const paymentHeader = request.headers.get("x-402-payment") || request.headers.get("x-payment-token");

  if (!paymentHeader) {
    return NextResponse.json({ status: 402, message: "Payment required.", payment: SKILL_CONFIG }, { status: 402 });
  }

  const isDemoToken = paymentHeader === "demo" || paymentHeader === "test";
  if (!isDemoToken) {
    try {
      const v = await fetch(new URL("/api/x402/verify", request.url).toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txHash: paymentHeader, capabilityId: SKILL_CONFIG.capabilityId }),
      });
      const vd = await v.json();
      if (!vd.verified) return NextResponse.json({ status: 402, error: "Payment verification failed" }, { status: 402 });
    } catch {
      return NextResponse.json({ error: "Payment verification unavailable" }, { status: 503 });
    }
  }

  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const { domain_or_url, keywords, location } = body;

  if (!domain_or_url && !keywords) {
    return NextResponse.json({ error: "Provide domain_or_url and/or keywords" }, { status: 400 });
  }

  let result;
  const openaiKey = process.env.OPENAI_API_KEY;

  const systemPrompt = `You are an expert SEO & competitor analysis agent with deep knowledge of Google ranking factors, SERP features, local pack, backlinks, and domain metrics.

When given a website/domain, keyword, or topic:
1. Use your knowledge to analyze ranking power: estimate domain authority, traffic indicators, page speed hints.
2. Identify top 10 organic competitors on Google (include featured snippets, local pack if location-relevant).
3. For local requests: include geo-targeted results if location is specified.
4. Return a JSON object with:
   - "rankingStrength": { "domainAuthority": string, "estimatedMonthlyTraffic": string, "backlinks": string, "topKeywords": string[] }
   - "competitors": array of { "position": number, "url": string, "title": string, "snippet": string, "whyTheyRank": string }
   - "keyInsights": string[] (3-5 actionable insights)
   - "localPack": array of { "name": string, "url": string, "rating": string } (if location-relevant, else empty array)
   - "summary": string (2-3 sentences)
   - "sources": string[]

Return ONLY valid JSON.`;

  const userMessage = `Analyze the SEO and Google ranking power of ${domain_or_url || "(no specific domain)"}${keywords ? ` for keyword(s): ${keywords}` : ""}${location ? `. Include local results for: ${location}` : ""}.`;

  if (openaiKey && openaiKey !== "sk-placeholder") {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMessage },
          ],
          temperature: 0.3,
          max_tokens: 2000,
        }),
      });
      const data = await res.json();
      result = JSON.parse(data.choices?.[0]?.message?.content);
    } catch {
      result = basicSeoAnalysis(domain_or_url, keywords, location);
    }
  } else {
    result = basicSeoAnalysis(domain_or_url, keywords, location);
  }

  const latencyMs = Date.now() - start;
  try {
    const s = getSupabase();
    await s.from("usage_logs").insert({
      capability_id: SKILL_CONFIG.capabilityId,
      payer_address: paymentHeader,
      payment_tx: paymentHeader,
      amount_usd: SKILL_CONFIG.priceUsd,
      latency_ms: latencyMs,
      success: true,
    });
  } catch {}

  return NextResponse.json({
    success: true,
    result,
    metadata: {
      skill: "seo-competitor-analysis",
      version: "1.0.0",
      latencyMs,
      billedAmount: SKILL_CONFIG.priceUsd,
      engine: openaiKey && openaiKey !== "sk-placeholder" ? "gpt-4o-mini" : "basic",
    },
  });
}

function basicSeoAnalysis(domain: string, keywords: string, location: string) {
  return {
    rankingStrength: {
      domainAuthority: "Unable to estimate — no live data available in basic mode",
      estimatedMonthlyTraffic: "N/A",
      backlinks: "N/A",
      topKeywords: keywords ? keywords.split(",").map((k: string) => k.trim()) : [],
    },
    competitors: [
      { position: 1, url: "https://example.com", title: "Top Competitor", snippet: "Live data requires OpenAI integration.", whyTheyRank: "N/A in basic mode" },
    ],
    keyInsights: [
      "Configure OPENAI_API_KEY for full AI-powered SEO analysis.",
      `Domain analyzed: ${domain || "none"}`,
      `Keywords: ${keywords || "none"}`,
      location ? `Location filter: ${location}` : "No location specified — national results assumed.",
    ],
    localPack: [],
    summary: `Basic mode — no AI key configured. Domain: ${domain || "N/A"}, Keywords: ${keywords || "N/A"}.`,
    sources: [],
  };
}
