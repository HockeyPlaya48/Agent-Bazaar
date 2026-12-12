import { createPublicClient, http, formatUnits } from "viem";
import { base } from "viem/chains";
import { createClient } from "@supabase/supabase-js";

const USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const USDC_DECIMALS = 6;
const USDC_TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

// All payments go to Agent Bazaar. Developer share is tracked for off-chain payout.
export const AGENT_BAZAAR_WALLET = "0xDfaAF0f10c7822a1D620623Bd66e4a1C6B19B906";
export const DEVELOPER_WALLET = "0x667dedfDCfA4EAEeC24e5718b1650f655b818E0B";
export const DEVELOPER_SHARE_PCT = 0.7; // developer gets 70%, Agent Bazaar keeps 30%

const baseClient = createPublicClient({
  chain: base,
  transport: http("https://mainnet.base.org"),
});

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return createClient(url, key);
}

export function isDemoToken(token: string | null): boolean {
  if (!token) return false;
  const v = token.toLowerCase().trim();
  return ["demo", "test", "paid"].includes(v) || v.startsWith("stripe_");
}

export interface PaymentResult {
  valid: boolean;
  demo: boolean;
  error?: string;
  amountUsd?: number;
  txHash?: string;
  fromAddress?: string;
}

export async function verifyX402Payment(
  paymentHeader: string | null,
  requiredUsd: number,
  skillId: string
): Promise<PaymentResult> {
  if (!paymentHeader) {
    return { valid: false, demo: false, error: "No payment provided" };
  }

  // Demo mode — allow testing without real payment
  if (isDemoToken(paymentHeader)) {
    return { valid: true, demo: true };
  }

  // Must be a Base tx hash
  if (!paymentHeader.startsWith("0x") || paymentHeader.length !== 66) {
    return {
      valid: false,
      demo: false,
      error: "X-402-Payment must be a Base transaction hash (0x...) or 'demo' for testing",
    };
  }

  const supabase = getSupabase();

  // Replay protection — reject already-used tx hashes
  const { data: existing } = await supabase
    .from("payments")
    .select("id")
    .eq("tx_hash", paymentHeader)
    .single();

  if (existing) {
    return { valid: false, demo: false, error: "Transaction already used for a previous payment" };
  }

  // Verify on-chain
  let receipt;
  try {
    receipt = await baseClient.getTransactionReceipt({
      hash: paymentHeader as `0x${string}`,
    });
  } catch {
    return { valid: false, demo: false, error: "Transaction not found on Base mainnet" };
  }

  if (!receipt || receipt.status !== "success") {
    return { valid: false, demo: false, error: "Transaction failed or not confirmed" };
  }

  // Parse USDC Transfer event
  const usdcLogs = receipt.logs.filter(
    (log) => log.address.toLowerCase() === USDC_ADDRESS.toLowerCase()
  );

  let amountUsd = 0;
  let fromAddress = "";
  let toAddress = "";

  for (const log of usdcLogs) {
    if (log.topics[0] === USDC_TRANSFER_TOPIC) {
      fromAddress = `0x${log.topics[1]?.slice(26)}`;
      toAddress = `0x${log.topics[2]?.slice(26)}`;
      amountUsd = parseFloat(formatUnits(BigInt(log.data), USDC_DECIMALS));
    }
  }

  if (!toAddress) {
    return { valid: false, demo: false, error: "No USDC transfer found in transaction" };
  }

  if (toAddress.toLowerCase() !== AGENT_BAZAAR_WALLET.toLowerCase()) {
    return {
      valid: false,
      demo: false,
      error: `Payment must be sent to Agent Bazaar wallet: ${AGENT_BAZAAR_WALLET}`,
    };
  }

  if (amountUsd < requiredUsd) {
    return {
      valid: false,
      demo: false,
      error: `Insufficient payment. Required: $${requiredUsd} USDC, received: $${amountUsd} USDC`,
    };
  }

  // Record payment (developer share tracked off-chain via DEVELOPER_WALLET / DEVELOPER_SHARE_PCT)
  await supabase.from("payments").insert({
    capability_id: skillId,
    payer_address: fromAddress,
    receiver_address: toAddress,
    tx_hash: paymentHeader,
    network: "base",
    token: "USDC",
    amount_usd: amountUsd,
    amount_wei: Math.round(amountUsd * 1e6).toString(),
    verified: true,
    verified_at: new Date().toISOString(),
  });

  return { valid: true, demo: false, amountUsd, txHash: paymentHeader, fromAddress };
}

export function paymentRequiredResponse(skillId: string, priceUsd: number, description: string) {
  return {
    status: 402,
    message: "Payment required",
    x402: {
      version: 1,
      accepts: [
        {
          scheme: "usdcTransfer",
          network: "eip155:8453",
          maxAmountRequired: String(Math.round(priceUsd * 1e6)),
          resource: `https://agent-bazaar.com/api/x402/${skillId}`,
          description,
          mimeType: "application/json",
          payTo: AGENT_BAZAAR_WALLET,
          maxTimeoutSeconds: 300,
          asset: USDC_ADDRESS,
          extra: {
            name: "USD Coin",
            version: "2",
          },
        },
      ],
    },
    howToPay: {
      step1: `Send $${priceUsd} USDC to ${AGENT_BAZAAR_WALLET} on Base mainnet`,
      step2: "Include the transaction hash in the X-402-Payment header",
      step3: "Resend your POST request",
      testMode: "Use X-402-Payment: demo to test without payment",
      usdcContract: USDC_ADDRESS,
      chain: "Base mainnet (chainId 8453)",
    },
  };
}
