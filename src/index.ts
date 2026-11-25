#!/usr/bin/env node
import { verify } from "@flarenetwork/flare-tx-verifier-lib";
import { displayVerification } from "./formatter.js";
import readline from "node:readline";
import clipboard from "clipboardy";

const CLIPBOARD_POLL_INTERVAL = 500;

async function main(): Promise<number> {
  const input = process.argv[2];
  if (input !== undefined) {
    return verifyInput(input);
  }
  return watchClipboard();
}

async function verifyInput(input: string): Promise<number> {
  const verification = await verify(input.trim());
  if (verification == null) {
    console.error("Transaction verification did not succeed");
    return 1;
  }
  displayVerification(verification);
  return 0;
}

async function watchClipboard(): Promise<number> {
  if (!process.stdin.isTTY) {
    console.error("Reading from the clipboard requires an interactive terminal. Pass the transaction as an argument.");
    return 1;
  }

  readline.emitKeypressEvents(process.stdin);
  process.stdin.setRawMode(true);
  process.stdin.on("keypress", (_str, key) => {
    // normal exit, the only way to leave clipboard mode
    if (key.name === "c" && key.ctrl === true) {
      process.exit(0);
    }
  });

  show("Reading from clipboard...");

  let lastText: string | undefined;
  let lastError: string | undefined;

  while (true) {
    await sleep(CLIPBOARD_POLL_INTERVAL);

    let text: string;
    try {
      text = (await clipboard.read()).trim();
      lastError = undefined;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message !== lastError) {
        lastError = message;
        lastText = undefined;
        show(`Could not read from the clipboard: ${message}`);
      }
      continue;
    }
    if (!text || text === lastText) {
      continue;
    }
    lastText = text;

    // clear the previous result so it cannot be mistaken for the new one
    show("Verifying...");
    const verification = await verify(text);
    if (verification == null) {
      show("Clipboard content is not a valid transaction. Waiting...");
    } else {
      console.clear();
      displayVerification(verification);
      console.log("\nPress Ctrl+C to exit.");
    }
  }
}

function show(message: string) {
  console.clear();
  console.log(`${message}\n\nPress Ctrl+C to exit.`);
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

main().then(
  (exitCode) => {
    process.exitCode = exitCode;
  },
  (error) => {
    console.error(`Unexpected error: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
);
