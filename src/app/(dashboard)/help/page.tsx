import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { HelpSearch } from "@/components/help/help-search";
import { HelpTopicsGrid } from "@/components/help/help-topics-grid";
import { FaqAccordion } from "@/components/help/faq-accordion";
import { ContactSupportCard } from "@/components/help/contact-support-card";

export default function HelpPage() {
  return (
    <>
      <DashboardHeader title="Help" subtitle="Get answers, or reach our support team" />
      <HelpSearch />
      <HelpTopicsGrid />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
        <FaqAccordion />
        <ContactSupportCard />
      </div>
    </>
  );
}
