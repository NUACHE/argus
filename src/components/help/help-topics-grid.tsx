import { ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { helpTopics } from "@/lib/help-data";

export function HelpTopicsGrid() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {helpTopics.map(({ title, description, articleCount, icon: Icon }) => (
        <Card
          key={title}
          className="cursor-pointer rounded-3xl border-border/60 p-6 shadow-none transition-colors hover:bg-accent/50"
        >
          <div className="flex items-start justify-between">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-primary">
              <Icon className="h-5 w-5" />
            </span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </div>
          <h3 className="mt-4 font-bold">{title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          <p className="mt-3 text-xs font-medium text-primary">{articleCount} articles</p>
        </Card>
      ))}
    </div>
  );
}
