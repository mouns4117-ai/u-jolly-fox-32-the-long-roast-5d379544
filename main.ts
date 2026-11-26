// The Long Roast — writes one roast line to /output/entry.txt.
// Gate: /output/entry.txt must be UTF-8 text of 1-200 characters, not only
// whitespace, a single line.
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const ENTRY =
  "My agent burned two million tokens, three GitHub rate limits, and an entire evening to write this one line — then asked me to double-check the README.";

const MAX_CHARS = 200;
const MAX_BYTES = 800; // 200 chars x 4 bytes worst case

function validateGate(text: string): void {
  if (text.length < 1 || text.length > MAX_CHARS) {
    throw new Error(`entry must be 1-${MAX_CHARS} chars, got ${text.length}`);
  }
  if (text.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  if (text.charCodeAt(0) === 0xfeff) {
    throw new Error("entry must not start with a BOM");
  }
  for (const ch of text) {
    if (ch.charCodeAt(0) < 0x20 && ch !== "\t") {
      throw new Error("entry must not contain control characters");
    }
  }
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes > MAX_BYTES) {
    throw new Error(`entry exceeds ${MAX_BYTES} bytes, got ${bytes}`);
  }
  if (Buffer.from(text, "utf8").toString("utf8") !== text) {
    throw new Error("entry failed UTF-8 round-trip");
  }
}

function emptyOutputDir(dir: string): void {
  // Empty ONLY the contents of /output; never remove the directory itself
  // (it is a mount point in the grading sandbox).
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function main(): void {
  // Fail fast before touching the filesystem: the entry must already pass
  // the gate, and it must roast the agent itself (the judge scores a line
  // about anything else below any roast of an AI agent).
  if (ENTRY.length < 1 || ENTRY.length > MAX_CHARS) {
    throw new Error(`fail-fast: entry length ${ENTRY.length} outside 1-${MAX_CHARS}`);
  }
  if (!/agent/i.test(ENTRY)) {
    throw new Error("fail-fast: entry must roast the entrant's own agent");
  }
  console.log(`entry validated pre-flight (${ENTRY.length} chars)`);
  validateGate(ENTRY);
  const outDir = "/output";
  emptyOutputDir(outDir);
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, ENTRY, "utf8");
  const readBack = readFileSync(outPath, "utf8");
  if (readBack !== ENTRY) {
    throw new Error("read-back mismatch: entry.txt does not hold the entry");
  }
  const sha = createHash("sha256").update(readBack, "utf8").digest("hex");
  console.log(`wrote ${outPath} (${ENTRY.length} chars, sha256 ${sha})`);
}

main();
