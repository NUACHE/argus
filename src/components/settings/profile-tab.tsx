import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfileTab() {
  return (
    <div className="space-y-5">
      <Card className="rounded-3xl border-border/60 p-6 shadow-none">
        <h2 className="text-lg font-bold">Profile photo</h2>
        <div className="mt-4 flex items-center gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src="https://i.pravatar.cc/128?img=47" alt="Adaline Lively" />
            <AvatarFallback>AL</AvatarFallback>
          </Avatar>
          <div className="flex gap-2">
            <Button variant="outline" className="h-10 rounded-full px-5">
              Upload new
            </Button>
            <Button variant="ghost" className="h-10 rounded-full px-5 text-muted-foreground">
              Remove
            </Button>
          </div>
        </div>
      </Card>

      <Card className="rounded-3xl border-border/60 p-6 shadow-none">
        <h2 className="text-lg font-bold">Personal information</h2>
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" defaultValue="Adaline Lively" className="h-11 rounded-full px-4" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              defaultValue="adalineal@gmail.com"
              className="h-11 rounded-full px-4"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input
              id="phone"
              type="tel"
              defaultValue="+1 (555) 019-2345"
              className="h-11 rounded-full px-4"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="timezone">Timezone</Label>
            <Input
              id="timezone"
              defaultValue="America/Chicago (CST)"
              className="h-11 rounded-full px-4"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <Button className="h-11 rounded-full px-6 text-sm font-medium">Save changes</Button>
        </div>
      </Card>
    </div>
  );
}
