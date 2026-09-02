import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { RatesHydrator } from "@/components/rates-hydrator";
import { ensureFreshRates, getLiveRatesSnapshot, getRatesInfo } from "@/lib/currency";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Blocks only on the very first request after a cold start (no cached
  // rates yet); every request after that is a non-blocking background
  // refresh, so this doesn't add latency to normal page loads.
  await ensureFreshRates();

  const rates = getLiveRatesSnapshot();
  const { lastUpdated } = getRatesInfo();

  return (
    <>
      <RatesHydrator rates={rates} fetchedAtMs={lastUpdated?.getTime() ?? 0} />
      <DashboardShell>{children}</DashboardShell>
    </>
  );
}
