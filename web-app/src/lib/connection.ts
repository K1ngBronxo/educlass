export function conserveData() {
  if (typeof navigator === "undefined") return true;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
    .connection;
  return !navigator.onLine || connection?.saveData || /2g/.test(connection?.effectiveType ?? "");
}
