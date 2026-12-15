import { useRouter } from '@/core/i18n/navigation';
import { setEditorHandoff } from '@/lib/editor-handoff';
import { track } from '@/lib/track';

/** Open a drawing from a tool page in the online editor, without re-picking it. */
export function useEditOnline(tool: string) {
  const router = useRouter();
  return (file: File, template?: string) => {
    track('tool_edit_online', { tool });
    setEditorHandoff(file, template);
    router.push('/online');
  };
}
