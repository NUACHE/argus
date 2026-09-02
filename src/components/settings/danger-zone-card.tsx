import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function DangerZoneCard() {
  return (
    <Card className="rounded-3xl border-destructive/30 bg-destructive/5 p-6 shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-destructive">Delete account</h2>
          <p className="mt-1 text-sm text-foreground/70">
            Permanently delete your account and all associated data. This cannot be undone.
          </p>
        </div>
        <Button variant="destructive" className="h-11 shrink-0 rounded-full px-6 text-sm font-medium">
          Delete account
        </Button>
      </div>
    </Card>
  );
}
