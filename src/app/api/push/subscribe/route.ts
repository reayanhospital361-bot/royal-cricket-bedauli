import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";

export async function POST(request: Request) {
  try {
    const { token } = await request.json();

    if (typeof token !== "string" || token.length < 20 || token.length > 5000) {
      return NextResponse.json({ error: "Invalid notification token" }, { status: 400 });
    }

    await adminDb.collection("pushSubscriptions").doc(token).set({
      token,
      updatedAt: new Date().toISOString(),
      active: true,
    }, { merge: true });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PUSH_SUBSCRIBE_ERROR:", error);
    const message = error instanceof Error ? error.message : "Unknown server error";
    return NextResponse.json({
      error: message.slice(0, 300)
    }, { status: 500 });
  }
}
