import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { StatementPayload } from "@/app/statement/page";
import crypto from "crypto";

export const dynamic = "force-dynamic";

const STATEMENT_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

/**
 * Generate a short, URL-friendly random ID (8 chars)
 */
function generateShortId(): string {
  return crypto.randomBytes(6).toString("base64url").slice(0, 8);
}

/**
 * POST /api/statement
 * Requires authenticated Firebase user; saves a statement payload and returns a short ID.
 */
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.split("Bearer ")[1];
    let uid: string;
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      uid = decoded.uid;
    } catch {
      return NextResponse.json({ error: "Invalid auth token" }, { status: 401 });
    }

    const body: StatementPayload = await req.json();

    if (!body.owner || !body.friend || typeof body.balance !== "number") {
      return NextResponse.json(
        { error: "Invalid statement payload: missing owner, friend, or balance." },
        { status: 400 }
      );
    }

    const shortId = generateShortId();
    const docRef = adminDb.collection("shared_statements").doc(shortId);
    const now = Date.now();

    await docRef.set({
      createdBy: uid,
      owner: String(body.owner).slice(0, 120),
      friend: String(body.friend).slice(0, 120),
      currency: String(body.currency || "INR").slice(0, 10),
      balance: Number(body.balance) || 0,
      upiId: body.upiId ? String(body.upiId).trim().slice(0, 120) : null,
      generatedAt: body.generatedAt || new Date(now).toISOString(),
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + STATEMENT_TTL_MS).toISOString(),
      entries: (Array.isArray(body.entries) ? body.entries : [])
        .slice(0, 100)
        .map((e) => ({
          id: e.id || null,
          note: String(e.note || "").slice(0, 200),
          amount: Number(e.amount) || 0,
          type: e.type || "owe",
          direction: e.direction || null,
          date: String(e.date || ""),
        })),
    });

    return NextResponse.json({
      id: shortId,
      success: true,
    });
  } catch (error: unknown) {
    console.error("Error creating shared statement:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to generate statement short-link";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * GET /api/statement?id=xxx
 * Retrieves a statement by its short ID (rejecting expired statements).
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Missing statement ID" },
        { status: 400 }
      );
    }

    const docSnap = await adminDb.collection("shared_statements").doc(id).get();

    if (!docSnap.exists) {
      return NextResponse.json(
        { error: "Statement not found or expired" },
        { status: 404 }
      );
    }

    const data = docSnap.data() as StatementPayload & { expiresAt?: string };
    if (data.expiresAt && new Date(data.expiresAt).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Statement link has expired" },
        { status: 404 }
      );
    }

    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Error retrieving shared statement:", error);
    const message =
      error instanceof Error ? error.message : "Failed to retrieve statement";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
