import { Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function HelpSearch() {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <h2 className="text-lg font-bold">How can we help?</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Search our help center or browse a topic below.
      </p>

      <div className="relative mt-4">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search for articles, e.g. “export transactions”"
          className="h-12 rounded-full pl-11 pr-4"
        />
      </div>
    </Card>
  );
}
