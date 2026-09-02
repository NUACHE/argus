import { Laptop, Smartphone } from "lucide-react";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { sessions } from "@/lib/settings-data";

export function SecurityTab() {
  return (
    <div className="space-y-5">
      <Card className="rounded-3xl border-border/60 p-6 shadow-none">
        <h2 className="text-lg font-bold">Change password</h2>
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="current-password">Current password</Label>
            <PasswordInput id="current-password" placeholder="Enter current password" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <PasswordInput id="new-password" placeholder="Must be 8 characters" minLength={8} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-new-password">Confirm new password</Label>
            <PasswordInput id="confirm-new-password" placeholder="Repeat new password" />
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <Button className="h-11 rounded-full px-6 text-sm font-medium">Update password</Button>
        </div>
      </Card>

      <Card className="rounded-3xl border-border/60 p-6 shadow-none">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Two-factor authentication</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add an extra layer of security with a verification code at sign in.
            </p>
          </div>
          <Switch defaultChecked aria-label="Two-factor authentication" />
        </div>
      </Card>

      <Card className="rounded-3xl border-border/60 p-6 shadow-none">
        <h2 className="text-lg font-bold">Active sessions</h2>
        <ul className="mt-4 space-y-1">
          {sessions.map((session) => {
            const Icon = session.device.includes("iPhone") ? Smartphone : Laptop;
            return (
              <li
                key={session.id}
                className="flex items-center justify-between rounded-2xl px-2 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="leading-tight">
                    <p className="font-bold">
                      {session.device}
                      {session.current && (
                        <span className="ml-2 rounded-full bg-success-foreground px-2 py-0.5 text-xs font-semibold text-success">
                          This device
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {session.location} · {session.lastActive}
                    </p>
                  </div>
                </div>

                {!session.current && (
                  <Button variant="ghost" className="h-9 rounded-full px-4 text-sm text-destructive hover:bg-destructive/10">
                    Log out
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
