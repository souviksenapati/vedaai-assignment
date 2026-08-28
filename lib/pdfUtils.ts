/**
 * PDF utility functions.
 * 
 * Strategy: Send PDFs directly as base64 to Gemini (which natively supports PDF input),
 * rather than converting to images server-side (which requires canvas/node-canvas).
 * 
 * For page count on server side, we use a lightweight byte-scan approach.
 */

/**
 * Get page count from a PDF buffer by scanning for /Page dictionary entries.
 * This is a fast, dependency-free method (no rendering needed).
 */
export function getPageCountFromBuffer(buffer: Buffer): number {
  const text = buffer.toString('latin1');
  // Count /Type /Page entries (exclude /Pages which is the parent)
  const matches = text.match(/\/Type\s*\/Page[^s]/g);
  if (matches && matches.length > 0) return matches.length;
  // Fallback: look for page count in /Count field
  const countMatch = text.match(/\/Count\s+(\d+)/);
  if (countMatch) return parseInt(countMatch[1], 10);
  return 1;
}

/**
 * Convert a buffer to a base64 data URL for the given mime type.
 */
export function bufferToDataUrl(buffer: Buffer, mimeType: string): string {
  return `data:${mimeType};base64,${buffer.toString('base64')}`;
}
