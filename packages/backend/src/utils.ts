import { createHash } from "crypto";

import { HttpForge } from "ts-http-forge";

import { requireSDK } from "./sdk";
import { configStore } from "./stores/config";

export function hashString(str: string): string {
  return createHash("sha256").update(str).digest("hex");
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export function debugLog(message: string, ...args: unknown[]): void {
  const config = configStore.getConfig();
  if (config.debug) {
    requireSDK().console.log(`[Autorize Debug] ${message}`, ...args);
  }
}

export function resolveEnvVariables(value: string): string {
  const sdk = requireSDK();
  const envVarPattern = /{{\s*([A-Za-z0-9_]+)\s*}}/g;

  return value.replace(envVarPattern, (match, varName) => {
    const envValue = sdk.env.getVar(varName);
    return envValue ?? match;
  });
}

export function Uint8ArrayToString(data: Uint8Array): string {
  let output = "";
  const chunkSize = 256;
  for (let i = 0; i < data.length; i += chunkSize) {
    output += String.fromCharCode(...data.subarray(i, i + chunkSize));
  }
  return output;
}

/**
 * Removes headers from a raw request. Only the head is rewritten: the body
 * bytes are copied as they are, since the request is not always valid UTF-8.
 */
export function removeRawHeaders(
  raw: Uint8Array,
  headers: string[],
): Uint8Array {
  const bodyStart = findBodyStart(raw);

  let forge = HttpForge.create(Uint8ArrayToString(raw.subarray(0, bodyStart)));
  for (const header of headers) {
    forge = forge.removeHeader(header);
  }
  const head = forge.build();

  const result = new Uint8Array(head.length + raw.length - bodyStart);
  for (let i = 0; i < head.length; i++) {
    result[i] = head.charCodeAt(i);
  }
  result.set(raw.subarray(bodyStart), head.length);
  return result;
}

function findBodyStart(raw: Uint8Array): number {
  const lf = 0x0a;
  const cr = 0x0d;
  for (let i = 0; i < raw.length - 1; i++) {
    if (raw[i] !== lf) continue;
    if (raw[i + 1] === lf) return i + 2;
    if (raw[i + 1] === cr && raw[i + 2] === lf) return i + 3;
  }
  return raw.length;
}

export function utf8ByteLength(text: string): number {
  let length = 0;
  for (const char of text) {
    const codePoint = char.codePointAt(0) ?? 0;
    if (codePoint < 0x80) length += 1;
    else if (codePoint < 0x800) length += 2;
    else if (codePoint < 0x10000) length += 3;
    else length += 4;
  }
  return length;
}

/*
  Get the similarity between two strings
  https://github.com/stephenjjbrown/string-similarity-js/blob/master/src/string-similarity.ts
*/
export const stringSimilarity = (
  str1: string,
  str2: string,
  substringLength: number = 2,
  caseSensitive: boolean = false,
) => {
  if (!caseSensitive) {
    str1 = str1.toLowerCase();
    str2 = str2.toLowerCase();
  }

  if (str1.length < substringLength || str2.length < substringLength) return 0;

  const map = new Map();
  for (let i = 0; i < str1.length - (substringLength - 1); i++) {
    const substr1 = str1.substr(i, substringLength);
    map.set(substr1, map.has(substr1) ? map.get(substr1) + 1 : 1);
  }

  let match = 0;
  for (let j = 0; j < str2.length - (substringLength - 1); j++) {
    const substr2 = str2.substr(j, substringLength);
    const count = map.has(substr2) ? map.get(substr2) : 0;
    if (count > 0) {
      map.set(substr2, count - 1);
      match++;
    }
  }

  return (match * 2) / (str1.length + str2.length - (substringLength - 1) * 2);
};
