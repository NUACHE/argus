// Runs on a schedule (see supabase/schema.sql for the pg_cron job that
// triggers this every minute). Finds to-do items whose reminder is due,
// pushes a notification to every device the owning user has subscribed
// from, and marks the reminder as sent so it isn't repeated.
//
// Deploy: supabase functions deploy send-reminders
// Secrets: supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com
// (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically.)

import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
);

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT")!,
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!
);

Deno.serve(async () => {
  const { data: dueItems, error } = await supabase
    .from("todo_items")
    .select("id, user_id, title")
    .not("remind_at", "is", null)
    .lte("remind_at", new Date().toISOString())
    .eq("reminder_sent", false);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
  if (!dueItems || dueItems.length === 0) {
    return new Response(JSON.stringify({ sent: 0 }));
  }

  let sent = 0;

  for (const item of dueItems) {
    // Mark sent first — a reminder that fails to deliver to every device
    // shouldn't be retried forever on the next run.
    await supabase.from("todo_items").update({ reminder_sent: true }).eq("id", item.id);

    const { data: subscriptions } = await supabase
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", item.user_id);

    if (!subscriptions || subscriptions.length === 0) continue;

    const payload = JSON.stringify({
      title: "Reminder",
      body: item.title,
      url: "/todos",
    });

    for (const sub of subscriptions) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        );
        sent++;
      } catch (err) {
        // 404/410 means the browser dropped this subscription (uninstalled,
        // permissions revoked, etc.) — stop trying to push to it.
        const statusCode = (err as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await supabase.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
    }
  }

  return new Response(JSON.stringify({ sent }));
});
