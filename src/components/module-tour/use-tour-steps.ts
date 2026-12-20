import { createElement, useMemo } from 'react';
import { CircleHelp, FilePen, MessageCircleQuestion, Paperclip } from 'lucide-react';
import type { SidebarSectionProps } from '@/components/sidebar/sidebar';
import { MODULE_TOUR_ASSISTANT, MODULE_TOUR_GROUPS, MODULE_TOUR_TEXT, type ModuleTourContent } from '@/config/module-tour';
import { useAssistantStatus } from '@/hooks/use-assistant-status';
import { useMeStore } from '@/stores/useMeStore';
import { useModuleTourStore } from '@/stores/useModuleTourStore';

const ASSISTANT_ICONS = [MessageCircleQuestion, FilePen, CircleHelp, Paperclip];

export interface TourStep {
  /** Khớp `data-tour-group` của Sidebar */
  groupKey: string;
  title: string;
  section: SidebarSectionProps;
  content: ModuleTourContent;
  /** Tiêu đề khối thẻ, khác mặc định khi bước không phải nhóm menu */
  featuresTitle?: string;
}

// Mỗi bước là một nhóm trong menu đã lọc quyền, nhóm không có quyền thì không xuất hiện
export function useTourSteps(sections: SidebarSectionProps[]) {
  const myId = useMeStore((s) => s.me?.user.id);
  const startedFor = useModuleTourStore((s) => s.userId);
  const step = useModuleTourStore((s) => s.step);

  // chỉ giới thiệu trợ lý khi nút APEX thật sự hiện (có quyền và doanh nghiệp đã bật)
  const hasAssistant = !!useAssistantStatus().status;

  const steps = useMemo(() => {
    const groups = sections.flatMap<TourStep>((section) => {
      const content = MODULE_TOUR_GROUPS.find((g) => section.items.some((i) => g.itemIds.includes(i.id)));
      if (!content) return [];
      return [{ groupKey: section.title ?? 'main', title: section.title ?? MODULE_TOUR_TEXT.mainTitle, section, content }];
    });
    if (!hasAssistant) return groups;
    const items = MODULE_TOUR_ASSISTANT.features.map((f, i) => ({ ...f, icon: createElement(ASSISTANT_ICONS[i], { size: 18 }) }));
    return [
      ...groups,
      {
        groupKey: MODULE_TOUR_ASSISTANT.key,
        title: MODULE_TOUR_TEXT.assistantTitle,
        section: { title: MODULE_TOUR_TEXT.assistantTitle, items },
        content: MODULE_TOUR_ASSISTANT,
        featuresTitle: MODULE_TOUR_TEXT.assistantFeatures,
      },
    ];
  }, [sections, hasAssistant]);

  const isOpen = !!startedFor && startedFor === myId && steps.length > 0;
  const index = Math.min(step, Math.max(steps.length - 1, 0));
  return { steps, index, isOpen, current: isOpen ? steps[index] : undefined };
}
