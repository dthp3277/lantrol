export interface ConnectParseResult {
  ok: boolean;
  unauthorized: boolean;
  message: string;
}

export function parseConnectOutput(stdout: string): ConnectParseResult {
  const out = stdout.trim();
  if (out === "") {
    return { ok: false, unauthorized: false, message: "no response from adb connect" };
  }
  if (/unauthorized/i.test(out)) {
    return {
      ok: false,
      unauthorized: true,
      message: "ADB authorization may be required on the TV. Check the TV screen and accept the prompt.",
    };
  }
  if (/already connected|connected to/.test(out)) {
    return { ok: true, unauthorized: false, message: out };
  }
  if (/cannot connect|failed to connect|unable to connect|connection refused|timed out|timeout|offline/.test(out)) {
    return { ok: false, unauthorized: false, message: out };
  }
  return { ok: false, unauthorized: false, message: out };
}

export function parseWmSize(stdout: string): { width: number; height: number } | null {
  const match = stdout.match(/Physical size:\s*(\d+)x(\d+)/i);
  if (match) return { width: Number(match[1]), height: Number(match[2]) };
  const fallback = stdout.match(/(\d+)x(\d+)/);
  if (fallback) return { width: Number(fallback[1]), height: Number(fallback[2]) };
  return null;
}

export function isUnauthorized(stdout: string, stderr: string): boolean {
  return /unauthorized/i.test(`${stdout} ${stderr}`);
}