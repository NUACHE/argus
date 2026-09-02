import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { contactChannels } from "@/lib/help-data";

export function ContactSupportCard() {
  return (
    <Card className="rounded-3xl border-border/60 p-6 shadow-none">
      <h2 className="text-lg font-bold">Contact support</h2>

      <ul className="mt-4 space-y-1">
        {contactChannels.map(({ title, description, actionLabel, icon: Icon }) => (
          <li key={title} className="flex items-center gap-3 rounded-2xl px-2 py-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
              <Icon className="h-4.5 w-4.5" />
            </span>
            <div className="leading-tight">
              <p className="font-bold">{title}</p>
              <p className="text-sm text-muted-foreground">{description}</p>
              <p className="mt-0.5 text-sm font-medium text-primary">{actionLabel}</p>
            </div>
          </li>
        ))}
      </ul>

      <Separator className="my-5" />

      <h3 className="font-bold">Send us a message</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Can&apos;t find what you&apos;re looking for? Describe your issue below.
      </p>
      <Textarea
        placeholder="Tell us what's going on..."
        className="mt-3 min-h-28 rounded-2xl"
      />
      <Button className="mt-3 h-11 w-full rounded-full text-sm font-medium">Send message</Button>
    </Card>
  );
}
