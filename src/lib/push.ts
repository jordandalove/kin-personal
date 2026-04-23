import webpush from "web-push";
import { prisma } from "@/lib/prisma";

let vapidConfigured = false;

function configureVapid() {
  if (vapidConfigured) return true;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT ?? "mailto:noreply@kin.local";
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;
  return true;
}

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  /** Optional tag — used to dedupe stacked notifications. */
  tag?: string;
};

/**
 * Send a Web Push notification to every active subscription for the given
 * household members, optionally excluding one user (the one who triggered
 * the event — we don't self-ping).
 *
 * Silent failure: bad/expired subscriptions are pruned; network errors are
 * logged and swallowed so callers can treat push as best-effort.
 */
export async function sendPushToHousehold(
  householdId: string,
  payload: PushPayload,
  opts: { excludeUserId?: string } = {}
): Promise<{ sent: number; pruned: number }> {
  if (!configureVapid()) {
    return { sent: 0, pruned: 0 };
  }

  const members = await prisma.householdMember.findMany({
    where: { householdId },
    select: { userId: true },
  });
  const userIds = members
    .map((m) => m.userId)
    .filter((id) => id !== opts.excludeUserId);

  if (userIds.length === 0) return { sent: 0, pruned: 0 };

  const subs = await prisma.pushSubscription.findMany({
    where: { userId: { in: userIds } },
  });

  let sent = 0;
  let pruned = 0;
  const toDelete: string[] = [];

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify(payload)
        );
        sent += 1;
      } catch (e) {
        const statusCode =
          typeof e === "object" && e !== null && "statusCode" in e
            ? (e as { statusCode: number }).statusCode
            : 0;
        // 404 / 410 mean the subscription is gone — prune it.
        if (statusCode === 404 || statusCode === 410) {
          toDelete.push(sub.id);
          pruned += 1;
        } else {
          console.error("[push] send failed", {
            statusCode,
            endpoint: sub.endpoint.slice(0, 60) + "…",
          });
        }
      }
    })
  );

  if (toDelete.length > 0) {
    await prisma.pushSubscription
      .deleteMany({ where: { id: { in: toDelete } } })
      .catch(() => {});
  }

  return { sent, pruned };
}

/**
 * Send a push notification to an explicit list of user ids — used by the
 * weekly-summary cron, which only notifies users who've opted in (not all
 * household members). Same prune-on-410 behavior as sendPushToHousehold.
 */
export async function sendPushToUsers(
  userIds: string[],
  payload: PushPayload
): Promise<{ sent: number; pruned: number }> {
  if (!configureVapid() || userIds.length === 0) {
    return { sent: 0, pruned: 0 };
  }

  const subs = await prisma.pushSubscription.findMany({
    where: { userId: { in: userIds } },
  });

  let sent = 0;
  let pruned = 0;
  const toDelete: string[] = [];

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          JSON.stringify(payload)
        );
        sent += 1;
      } catch (e) {
        const statusCode =
          typeof e === "object" && e !== null && "statusCode" in e
            ? (e as { statusCode: number }).statusCode
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          toDelete.push(sub.id);
          pruned += 1;
        } else {
          console.error("[push] send failed", {
            statusCode,
            endpoint: sub.endpoint.slice(0, 60) + "…",
          });
        }
      }
    })
  );

  if (toDelete.length > 0) {
    await prisma.pushSubscription
      .deleteMany({ where: { id: { in: toDelete } } })
      .catch(() => {});
  }

  return { sent, pruned };
}
