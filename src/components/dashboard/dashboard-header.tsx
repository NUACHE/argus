import { Search, Bell } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getCurrentUser } from "@/lib/supabase/get-current-user";

type DashboardHeaderProps = {
  title?: string;
  subtitle?: string;
};

export async function DashboardHeader({
  title,
  subtitle = "It is the best time to manage your finances",
}: DashboardHeaderProps) {
  const user = await getCurrentUser();
  const firstName = user?.fullName.split(" ")[0] ?? "there";

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          {title ?? `Welcome back, ${firstName}!`}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Search"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-card hover:bg-accent"
        >
          <Search className="h-[18px] w-[18px] text-foreground/70" />
        </button>
        <button
          type="button"
          aria-label="Notifications"
          className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-card hover:bg-accent"
        >
          <Bell className="h-[18px] w-[18px] text-foreground/70" />
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-white">
            3
          </span>
        </button>
        <div className="flex items-center gap-3 rounded-full border border-border bg-card py-1 pl-1 pr-1 sm:pr-4">
          <Avatar className="h-9 w-9 shrink-0">
            {user?.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.fullName} />}
            <AvatarFallback>{user?.initials ?? "?"}</AvatarFallback>
          </Avatar>
          <div className="hidden leading-tight sm:block">
            <p className="text-sm font-semibold">{user?.fullName ?? "Signed out"}</p>
            <p className="text-xs text-muted-foreground">{user?.email ?? "—"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
