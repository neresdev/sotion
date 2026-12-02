import {
  BookOpen,
  ClipboardList,
  Coffee,
  Compass,
  FileText,
  Folder,
  Lightbulb,
  NotebookPen,
  Rocket,
  Sparkles,
  Star,
  Target,
  type LucideIcon,
} from "lucide-react";

export const PAGE_ICONS = {
  FileText,
  Sparkles,
  BookOpen,
  Lightbulb,
  Target,
  Rocket,
  Star,
  Folder,
  NotebookPen,
  ClipboardList,
  Compass,
  Coffee,
} satisfies Record<string, LucideIcon>;

export type PageIconName = keyof typeof PAGE_ICONS;

export const PAGE_ICON_NAMES = Object.keys(PAGE_ICONS) as PageIconName[];

export function getPageIcon(name: string | null | undefined): LucideIcon {
  if (name && name in PAGE_ICONS) {
    return PAGE_ICONS[name as PageIconName];
  }
  return FileText;
}
