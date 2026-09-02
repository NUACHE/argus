import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { notificationSettings } from "@/lib/settings-data";

export function NotificationsTab() {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <h2 className="text-lg font-bold">Notification preferences</h2>

      <ul className="mt-2 divide-y divide-border/70">
        {notificationSettings.map((setting) => (
          <li key={setting.id} className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="font-medium">{setting.label}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{setting.description}</p>
            </div>
            <Switch defaultChecked={setting.defaultEnabled} aria-label={setting.label} />
          </li>
        ))}
      </ul>
    </Card>
  );
}
