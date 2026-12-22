import { MIB, type SizeIssue } from '@/lib/dwg-format';
import { track } from '@/lib/track';

/**
 * Whether files picked on a tool page actually open. Sends the file type, size
 * and outcome only; never the file name or its contents.
 */
export function trackToolOpen(tool: string, file: File, sample = false) {
  const started = Date.now();
  const ext = /\.(dwg|dxf|pdf)$/i.exec(file.name)?.[1].toLowerCase() ?? 'other';
  const base = {
    tool,
    ext,
    size_kb: Math.round(file.size / 1024),
    // Our own sample always opens: keep it out of the success rate.
    ...(sample && { sample: 1 }),
  };
  return {
    success: () =>
      track('tool_open_success', {
        ...base,
        duration_ms: Date.now() - started,
      }),
    failed: (reason: string, issue?: SizeIssue) =>
      track('tool_open_failed', {
        ...base,
        reason,
        duration_ms: Date.now() - started,
        ...(issue && { stage: issue.stage, limit_mib: issue.limit / MIB }),
      }),
    /** Binary DXF goes straight to the online editor instead of the preview. */
    handoff: () => track('tool_open_handoff', base),
  };
}
