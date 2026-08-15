import type { AndroidKey } from "../adb/adb-types.js";
import { logger } from "../logger.js";

const SAFE_CHARS = new Set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.:@+=,/");

const KEY_EVENTS: Record<string, string> = {
  " ": "KEYCODE_SPACE",
  "\n": "KEYCODE_ENTER",
  "\t": "KEYCODE_TAB",
  ",": "KEYCODE_COMMA",
  ".": "KEYCODE_PERIOD",
  "-": "KEYCODE_MINUS",
  "/": "KEYCODE_SLASH",
  "=": "KEYCODE_EQUALS",
  ";": "KEYCODE_SEMICOLON",
  "'": "KEYCODE_APOSTROPHE",
  "[": "KEYCODE_LEFT_BRACKET",
  "]": "KEYCODE_RIGHT_BRACKET",
  "\\": "KEYCODE_BACKSLASH",
  "`": "KEYCODE_GRAVE",
};

export interface KeyInput {
  key: AndroidKey;
}

/**
 * Translates arbitrary user text into a sequence of safe adb input commands.
 * Never concatenates raw text into a shell string; each command uses an
 * argument array, and shell-dangerous characters are sent as key events.
 */
export async function typeText(
  type: (text: string) => Promise<unknown>,
  keyevent: (keycode: string) => Promise<unknown>,
  text: string
): Promise<void> {
  let buffer = "";

  const flush = async (): Promise<void> => {
    if (buffer.length === 0) return;
    await type(buffer);
    buffer = "";
  };

  for (const ch of text) {
    if (SAFE_CHARS.has(ch)) {
      buffer += ch;
      continue;
    }
    const keycode = KEY_EVENTS[ch];
    if (keycode !== undefined) {
      await flush();
      await keyevent(keycode);
    } else {
      await flush();
      logger.debug(`No safe mapping for character`, { char: ch });
    }
  }
  await flush();
}