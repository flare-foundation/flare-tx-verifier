import { type TxVerification, type TxVerificationParameter, txtype } from "@flarenetwork/flare-tx-verifier-lib";
import { formatEther } from "ethers";

const USE_COLOR = process.stdout.isTTY === true && !process.env.NO_COLOR;
const BLUE = USE_COLOR ? "\x1b[34m" : "";
const RED = USE_COLOR ? "\x1b[31m" : "";
const RESET = USE_COLOR ? "\x1b[0m" : "";

const CURRENCY_SYMBOLS: Record<string, string> = {
  "Flare Mainnet": "FLR",
  "Songbird Canary-Network": "SGB",
  "Flare Testnet Coston2": "C2FLR",
  "Flare Testnet Coston": "CFLR",
};

const STAKING_TYPES: Array<string> = [txtype.ADD_DELEGATOR_P, txtype.ADD_VALIDATOR_P];
const AUTO_RENEWED_VALIDATOR_TYPES: Array<string> = [
  txtype.ADD_AUTO_RENEWED_VALIDATOR_P,
  txtype.UPDATE_AUTO_RENEWED_VALIDATOR_P,
  txtype.REMOVE_AUTO_RENEWED_VALIDATOR_P,
];

const DURATION_UNITS: Array<[string, number]> = [
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
];

export function displayVerification(verification: TxVerification) {
  const symbol = CURRENCY_SYMBOLS[verification.network];
  for (const [name, value] of Object.entries(verification)) {
    if (name === "type" || value === undefined) {
      continue;
    }
    if (name === "warnings") {
      displayWarnings(verification.warnings);
    } else if (name === "values") {
      displayField(
        name,
        verification.values.map((v) => formatAmount(v, symbol)),
        "",
        verification.type
      );
    } else if (name === "fee") {
      displayField(name, formatAmount(verification.fee as string, symbol), "", verification.type);
    } else {
      displayField(name, value, "", verification.type);
    }
  }
}

function displayField(name: string, value: unknown, indent: string, type: string) {
  const label = `${indent}${BLUE}${escapeText(name)}:${RESET}`;
  if (Array.isArray(value) && value.length === 0) {
    console.log(`${label} none`);
  } else if (name === "parameters" && Array.isArray(value)) {
    console.log(label);
    for (const item of value as Array<TxVerificationParameter>) {
      if (item.value !== undefined) {
        console.log(`${indent}  ${BLUE}${escapeText(item.name)}:${RESET} ${formatParameter(type, item)}`);
      }
    }
  } else if (Array.isArray(value)) {
    console.log(label);
    for (const item of value) {
      console.log(`${indent}  - ${formatScalar(item)}`);
    }
  } else if (value !== null && typeof value === "object") {
    console.log(label);
    for (const [key, item] of Object.entries(value)) {
      if (item !== undefined) {
        displayField(key, item, `${indent}  `, type);
      }
    }
  } else {
    console.log(`${label} ${formatScalar(value)}`);
  }
}

function displayWarnings(warnings: Array<string>) {
  if (warnings.length === 0) {
    console.log(`${BLUE}warnings:${RESET} none`);
    return;
  }
  console.log(`${RED}warnings:${RESET}`);
  for (const warning of warnings) {
    console.log(`  ${RED}- ${escapeText(warning)}${RESET}`);
  }
}

function formatParameter(type: string, item: TxVerificationParameter): string {
  const isStaking = STAKING_TYPES.includes(type);
  const isAutoRenewedValidator = AUTO_RENEWED_VALIDATOR_TYPES.includes(type);
  if (isStaking && (item.name === "startTime" || item.name === "endTime")) {
    return formatTime(item.value);
  }
  if (isAutoRenewedValidator && item.name === "period") {
    return formatPeriod(item.value);
  }
  if ((isStaking || isAutoRenewedValidator) && item.name === "delegationFee") {
    return `${formatScalar(item.value)}%`;
  }
  return formatScalar(item.value);
}

function formatAmount(wei: string, symbol: string | undefined): string {
  const [integer, fraction] = formatEther(wei).split(".");
  const amount = `${integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${fraction !== "0" ? `.${fraction}` : ""}`;
  return symbol ? `${amount} ${symbol}` : amount;
}

function formatTime(seconds: string): string {
  const date = /^\d+$/.test(seconds) ? new Date(Number(seconds) * 1e3) : undefined;
  if (date === undefined || Number.isNaN(date.getTime())) {
    return formatScalar(seconds);
  }
  return date.toLocaleString(undefined, { timeZoneName: "short" });
}

function formatPeriod(seconds: string): string {
  const total = Number(seconds);
  if (!/^\d+$/.test(seconds) || !Number.isSafeInteger(total)) {
    return formatScalar(seconds);
  }
  if (total === 0) {
    return "0 (validation ends after the current period)";
  }
  const parts: Array<string> = [];
  let rest = total;
  for (const [unit, size] of DURATION_UNITS) {
    const count = Math.floor(rest / size);
    rest %= size;
    if (count > 0) {
      parts.push(`${count} ${unit}${count === 1 ? "" : "s"}`);
    }
  }
  return `${parts.join(" ")} (${total} s)`;
}

// quotes only where needed to see where a string starts and ends
function formatScalar(value: unknown): string {
  const text = escapeText(String(value));
  return typeof value === "string" && (value === "" || value.trim() !== value) ? `"${text}"` : text;
}

// prevents terminal escape injection and disguised text
function escapeText(text: string): string {
  return text.replace(/[\\\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, (c) =>
    c === "\\" ? "\\\\" : `\\u{${c.codePointAt(0)?.toString(16)}}`
  );
}
