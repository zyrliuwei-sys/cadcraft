import { useEffect, useState } from 'react';

import {
  drawingLimits,
  MIB,
  STANDARD_LIMITS,
  type SizeIssue,
} from '@/lib/dwg-format';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';

// Use the standard budget on the server and first render to avoid a hydration
// mismatch. The actual file gate checks the browser again before reading.
export function useDrawingLimits() {
  const [limits, setLimits] = useState(STANDARD_LIMITS);
  useEffect(() => setLimits(drawingLimits()), []);
  return { dwg: limits.dwg / MIB, dxf: limits.dxf / MIB };
}

export function drawingSizeError(issue: SizeIssue) {
  const info = {
    size: (Math.ceil((10 * issue.bytes) / MIB) / 10).toLocaleString(
      getLocale()
    ),
    limit: issue.limit / MIB,
  };
  return issue.stage === 'converted'
    ? m['cad.online.import_error_converted'](info)
    : m['cad.online.import_error_large']({
        ...info,
        format: issue.stage.toUpperCase(),
      });
}
