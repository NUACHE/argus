import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SupabaseSetupNotice } from "@/components/supabase-setup-notice";
import { TransactionsPageContent } from "@/components/transactions/transactions-page-content";
import { createClient } from "@/lib/supabase/server";
import type { Transaction } from "@/lib/transactions-data";
import type { Asset } from "@/lib/assets-data";

export default async function TransactionsPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let transactions: Transaction[] = [];
  let assets: Asset[] = [];
  let schemaMissing = false;

  if (configured) {
    const supabase = await createClient();
    const [txResult, assetsResult] = await Promise.all([
      supabase
        .from("transactions")
        .select(
          "id, occurred_at, amount, name, method, category, status, asset_id, include_in_budget, transfer_group_id, assets(name, currency)"
        )
        .order("occurred_at", { ascending: false }),
      supabase
        .from("assets")
        .select("id, name, category, account, balance, currency, change_percent")
        .order("name", { ascending: true }),
    ]);

    if (txResult.error || assetsResult.error) {
      schemaMissing = true;
    } else {
      transactions = (txResult.data ?? []) as unknown as Transaction[];
      assets = (assetsResult.data ?? []) as Asset[];
    }
  }

  return (
    <>
      <DashboardHeader title="Transactions" subtitle="Overview of your activities" />
      {configured && !schemaMissing ? (
        <TransactionsPageContent initialTransactions={transactions} assets={assets} />
      ) : (
        <SupabaseSetupNotice reason={configured ? "schema-missing" : "unconfigured"} />
      )}
    </>
  );
}
