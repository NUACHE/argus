import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileTab } from "@/components/settings/profile-tab";
import { SecurityTab } from "@/components/settings/security-tab";
import { NotificationsTab } from "@/components/settings/notifications-tab";
import { PreferencesTab } from "@/components/settings/preferences-tab";
import { DangerZoneCard } from "@/components/settings/danger-zone-card";

export default function SettingsPage() {
  return (
    <>
      <DashboardHeader title="Settings" subtitle="Manage your account and preferences" />

      <Tabs defaultValue="profile">
        <div className="overflow-x-auto">
          <TabsList className="h-11 w-max rounded-full bg-secondary p-1">
            <TabsTrigger value="profile" className="rounded-full px-4">
              Profile
            </TabsTrigger>
            <TabsTrigger value="security" className="rounded-full px-4">
              Security
            </TabsTrigger>
            <TabsTrigger value="notifications" className="rounded-full px-4">
              Notifications
            </TabsTrigger>
            <TabsTrigger value="preferences" className="rounded-full px-4">
              Preferences
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="profile" className="mt-5">
          <ProfileTab />
        </TabsContent>
        <TabsContent value="security" className="mt-5">
          <SecurityTab />
        </TabsContent>
        <TabsContent value="notifications" className="mt-5">
          <NotificationsTab />
        </TabsContent>
        <TabsContent value="preferences" className="mt-5">
          <PreferencesTab />
        </TabsContent>
      </Tabs>

      <DangerZoneCard />
    </>
  );
}
