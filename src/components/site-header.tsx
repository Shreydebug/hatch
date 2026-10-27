import { ObjectId } from "mongodb";
import { getSessionUser } from "@/lib/auth";
import { unreadNotificationCount } from "@/server/notifications";
import { HeaderClient } from "./header-client";

export async function SiteHeader() {
  const user = await getSessionUser();
  let unread = 0;
  if (user) {
    try {
      unread = await unreadNotificationCount(new ObjectId(user.id));
    } catch {
      unread = 0;
    }
  }
  return <HeaderClient user={user} unread={unread} />;
}
