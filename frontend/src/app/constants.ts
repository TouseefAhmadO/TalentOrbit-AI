import {
  Sparkles,
  LayoutDashboard,
  BriefcaseBusiness,
  CalendarDays,
  ChartColumn,
  Columns3,
  Users,
} from "lucide-react";

export const sections = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Pipeline", icon: Columns3 },
  { label: "Candidates", icon: Users },
  { label: "Jobs", icon: BriefcaseBusiness },
  { label: "Interviews", icon: CalendarDays },
  { label: "Analytics", icon: ChartColumn },
  { label: "AI Résumés", icon: Sparkles },
] as const;
