import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { ProgressPageContent } from "@/components/progress/progress-page-content";

export default function ProgressPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  return (
    <>
      <DashboardHeader title="Progress" subtitle="Consistency, habits, goals and what's coming up" />
      {/* Data loads in the browser: the periods depend on the user's own "today". */}
      {configured ? <ProgressPageContent /> : <SupabaseSetupNotice reason="unconfigured" />}
    </>
  );
}
