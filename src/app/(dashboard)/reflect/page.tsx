import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { ReflectPageContent } from "@/components/reflect/reflect-page-content";
import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/dates";
import { checkinColumns, reviewColumns, type Checkin, type Review } from "@/lib/reflect-data";

// Enough check-ins for the 14-day strip, the stress warning and a streak.
const CHECKIN_DAYS = 120;

export default async function ReflectPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let checkins: Checkin[] = [];
  let reviews: Review[] = [];
  let schemaMissing = false;

  if (configured) {
    const supabase = await createClient();
    const since = addDays(new Date().toISOString().slice(0, 10), -CHECKIN_DAYS);
    const [checkinsResult, reviewsResult] = await Promise.all([
      supabase.from("daily_checkins").select(checkinColumns).gte("date", since),
      supabase.from("reviews").select(reviewColumns).order("period_start", { ascending: false }),
    ]);
    if (checkinsResult.error || reviewsResult.error) {
      schemaMissing = true;
    } else {
      checkins = (checkinsResult.data ?? []) as Checkin[];
      reviews = (reviewsResult.data ?? []) as Review[];
    }
  }

  return (
    <>
      <DashboardHeader title="Reflect" subtitle="Daily check-in and your weekly, monthly, quarterly and annual reviews" />
      {configured && !schemaMissing ? (
        <ReflectPageContent
          initialCheckins={checkins}
          initialReviews={reviews}
          initialTab={tab === "review" ? "review" : "checkin"}
        />
      ) : (
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      )}
    </>
  );
}
