import { DatabaseZap } from "lucide-react";
import { Card } from "@/components/ui/card";

type SupabaseSetupNoticeProps = {
  reason?: "unconfigured" | "schema-missing";
  detail?: string;
};

export function SupabaseSetupNotice({
  reason = "unconfigured",
  detail,
}: SupabaseSetupNoticeProps) {
  const schemaMissing = reason === "schema-missing";

  return (
    <Card className="rounded-3xl border-border/60 p-8 text-center shadow-none">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
        <DatabaseZap className="h-5 w-5" />
      </span>
      <h2 className="mt-4 text-lg font-bold">
        {schemaMissing ? "The database schema needs an update" : "Connect a database to see live data"}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {schemaMissing
          ? "Supabase is connected, but a table or column this page needs isn't there yet. Re-run the reminder section of supabase/schema.sql in the SQL Editor."
          : "This page is wired up to Supabase but isn't connected yet."}
      </p>
      {detail ? (
        <p className="mx-auto mt-3 max-w-md rounded-xl bg-secondary px-3 py-2 font-mono text-xs text-foreground/80">
          {detail}
        </p>
      ) : null}

      <ol className="mx-auto mt-5 max-w-md space-y-2 text-left text-sm">
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">
            1
          </span>
          <span className="text-foreground/80">
            Create a free project at{" "}
            <span className="font-medium text-foreground">supabase.com</span>
          </span>
        </li>
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">
            2
          </span>
          <span className="text-foreground/80">
            Copy your Project URL and anon key into{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 text-xs">.env.local</code>
          </span>
        </li>
        <li className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-primary">
            3
          </span>
          <span className="text-foreground/80">
            Run{" "}
            <code className="rounded bg-secondary px-1.5 py-0.5 text-xs">
              supabase/schema.sql
            </code>{" "}
            in the SQL Editor
            {schemaMissing ? " — the reminder columns or push_subscriptions table aren't there yet" : ""}
          </span>
        </li>
      </ol>
    </Card>
  );
}
