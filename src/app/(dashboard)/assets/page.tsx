import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { AssetsPageContent } from "@/components/assets/assets-page-content";
import { createClient } from "@/lib/supabase/server";
import { getRatesInfo } from "@/lib/currency";
import type { Asset } from "@/lib/assets-data";

export default async function AssetsPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let assets: Asset[] = [];
  let schemaMissing = false;

  if (configured) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("assets")
      .select("id, name, category, account, balance, currency, change_percent")
      .order("created_at", { ascending: false });

    if (error) {
      schemaMissing = true;
    } else {
      assets = (data ?? []) as Asset[];
    }
  }

  const { isLive, lastUpdated } = getRatesInfo();
  const ratesInfo = { isLive, lastUpdatedIso: lastUpdated?.toISOString() ?? null };

  return (
    <>
      <DashboardHeader title="Assets" subtitle="Everything you own, in one place" />
      {configured && !schemaMissing ? (
        <AssetsPageContent initialAssets={assets} ratesInfo={ratesInfo} />
      ) : (
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      )}
    </>
  );
}
