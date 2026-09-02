import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ThemePreferenceRow } from "@/components/settings/theme-preference-row";

const dropdownPreferences = [
  { label: "Currency", value: "USD ($)" },
  { label: "Date format", value: "MM/DD/YYYY" },
  { label: "Language", value: "English (US)" },
];

export function PreferencesTab() {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <h2 className="text-lg font-bold">Preferences</h2>

      <div className="divide-y divide-border/70">
        <ThemePreferenceRow />

        {dropdownPreferences.map((pref) => (
          <div key={pref.label} className="flex items-center justify-between gap-4 py-4">
            <p className="font-medium">{pref.label}</p>
            <button
              type="button"
              className="flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-medium hover:bg-accent"
            >
              {pref.value}
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </Card>
  );
}
