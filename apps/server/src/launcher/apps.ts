import type { ADBManager } from "../adb/adb-manager.js";

const PACKAGES: Record<string, string> = {
  youtube: "com.google.android.youtube.tv",
};

export function isLaunchableApp(app: string): boolean {
  return Object.prototype.hasOwnProperty.call(PACKAGES, app);
}

export async function launchApp(adb: ADBManager, app: string): Promise<boolean> {
  const pkg = PACKAGES[app];
  if (!pkg) return false;
  const res = await adb.launchPackage(pkg);
  return res.success;
}