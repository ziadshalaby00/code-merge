import { countTokens } from 'gpt-tokenizer/encoding/o200k_base';

/**
 * Estimates how many tokens `text` costs when sent to an LLM.
 *
 * Uses OpenAI's o200k_base encoding, entirely offline. Other model
 * families (Claude, Gemini, …) tokenize differently, so treat the result
 * as an estimate and always show it with a `~`.
 */
export function estimateTokens(text: string): number {
  // Source code may legitimately contain strings such as `<|endoftext|>`.
  // By default the tokenizer throws on them; count them as plain text.
  return countTokens(text, { disallowedSpecial: new Set<string>() });
}

/** 950 → "950", 12_345 → "12.3k", 1_250_000 → "1.25M" */
export function formatTokens(count: number): string {
  if (count < 1000) {
    return String(count);
  }
  if (count < 999_950) {
    return `${(count / 1000).toFixed(1)}k`;
  }
  return `${(count / 1_000_000).toFixed(2)}M`;
}
