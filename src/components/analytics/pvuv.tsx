import { PVUV_LOADER } from '@/lib/pvuv';

/** pvuv.ai visitor statistics; what it may see is decided in lib/pvuv.ts. */
export function Pvuv() {
  return (
    <script id="pvuv-init" dangerouslySetInnerHTML={{ __html: PVUV_LOADER }} />
  );
}
