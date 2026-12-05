"use client"

import { useState, useMemo } from "react"
import { captureEvent } from "@/client/lib/observability"
import { toast } from "@/client/components/ui/use-toast"
import type { PageTemplateDisplaySummary } from "@/client/features/page-templates"
import type { PaletteCommand } from "./command-palette"
import {
  Monitor,
  Calendar,
  Mic,
  Mail,
  Briefcase,
  Image as ImageIcon,
  Link,
  Utensils,
  GraduationCap,
  Newspaper,
  HeartPulse,
  User,
  FileText,
} from "lucide-react"

function getCategoryIcon(category: string): React.ReactNode {
  const iconMap: Record<string, React.ReactNode> = {
    "Landing Page": <Monitor className="h-4 w-4" />,
    Event: <Calendar className="h-4 w-4" />,
    Podcast: <Mic className="h-4 w-4" />,
    "Contact/About": <Mail className="h-4 w-4" />,
    Business: <Briefcase className="h-4 w-4" />,
    Portfolio: <ImageIcon className="h-4 w-4" />,
    "Link in Bio": <Link className="h-4 w-4" />,
    Restaurant: <Utensils className="h-4 w-4" />,
    "CV/Resume": <GraduationCap className="h-4 w-4" />,
    "CV/Resume/Personal": <User className="h-4 w-4" />,
    Blog: <Newspaper className="h-4 w-4" />,
    Dashboard: <HeartPulse className="h-4 w-4" />,
  }
  return iconMap[category] ?? <FileText className="h-4 w-4" />
}

function TemplateThumbnailIcon({ template }: Readonly<{ template: PageTemplateDisplaySummary }>) {
  const [imageError, setImageError] = useState(false)
  const fallbackIcon = getCategoryIcon(template.category)

  if (imageError) {
    return <div className="flex h-6 w-6 items-center justify-center text-muted-foreground/50">{fallbackIcon}</div>
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- dynamic template thumbnail
    <img
      src={template.thumbnail}
      alt=""
      onError={() => setImageError(true)}
      className="h-6 w-6 rounded-md object-cover"
      aria-hidden="true"
    />
  )
}

export function usePageTemplateCommands({
  templates,
  onApplyPageTemplate,
}: {
  templates: ReadonlyArray<PageTemplateDisplaySummary>
  onApplyPageTemplate: (templateId: string) => void
}): ReadonlyArray<PaletteCommand> {
  return useMemo<ReadonlyArray<PaletteCommand>>(() => {
    return templates.map((template) => ({
      id: `page-template-${template.id}`,
      group: "Page Templates",
      label: `Apply template: ${template.name}`,
      description: template.description,
      keywords: [template.category, ...template.tags, "preview"],
      icon: <TemplateThumbnailIcon template={template} />,
      onSelect: () => {
        captureEvent("page_template_applied", { pageTemplateId: template.id, source: "command-palette" })
        onApplyPageTemplate(template.id)
        toast({ title: "Page template applied", description: template.name })
      },
    }))
  }, [templates, onApplyPageTemplate])
}
