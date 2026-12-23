import { NextResponse } from "next/server";
import { getAuth } from "firebase-admin/auth";
import { adminDb, adminMessaging, getAdminApp } from "@/lib/firebase-admin";


const ADMIN_UID = "cbSjvyIv2zaAaUJv4U4EY3hZgkD2";

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const idToken = authorization.startsWith("Bearer ")
      ? authorization.slice(7) : "";
    if (!idToken) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const decoded = await getAuth(getAdminApp()).verifyIdToken(idToken);
    if (decoded.uid !== ADMIN_UID) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }

    const { title, body, link } = await request.json();
    if (typeof title !== "string" || !title.trim() || title.length > 100 ||
        typeof body !== "string" || !body.trim() || body.length > 300) {
      return NextResponse.json({ error: "Enter a title and message" }, { status: 400 });
    }

    const snapshot = await adminDb.collection("pushSubscriptions")
      .where("active", "==", true).get();

    const tokens = snapshot.docs.map(doc => doc.id);
    if (!tokens.length) {
      return NextResponse.json({ success: true, sent: 0, message: "No subscribed devices yet." });
    }

    let sent = 0;
    for (let i = 0; i < tokens.length; i += 500) {
      const batch = tokens.slice(i, i + 500);
      const result = await adminMessaging.sendEachForMulticast({
        tokens: batch,
        notification: { title: title.trim(), body: body.trim() },
        data: { url: typeof link === "string" && link.startsWith("/") ? link : "/" },
        webpush: {
          fcmOptions: { link: typeof link === "string" && link.startsWith("/") ? link : "/" },
          notification: { icon: "/royal-cricket-logo.png", badge: "/royal-cricket-logo.png" }
        }
      });
      sent += result.successCount;
      result.responses.forEach((response, index) => {
        if (!response.success &&
            ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"].includes(response.error?.code || "")) {
          adminDb.collection("pushSubscriptions").doc(batch[index]).delete().catch(() => {});
        }
      });
    }
    return NextResponse.json({ success: true, sent });
  } catch (error) {
    console.error("Push send error:", error);
    const message = error instanceof Error ? error.message : "Unknown Firebase error";
    return NextResponse.json({ error: message.slice(0, 300) }, { status: 500 });
  }
}
