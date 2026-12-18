import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";
import {
  Group,
  GroupMemberInfo,
  GroupSettlement,
  GroupTransaction,
} from "@/types/group";
import { calculateMemberBalances } from "@/lib/groups/debt-simplification";

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.split("Bearer ")[1];
    const decodedToken = await adminAuth.verifyIdToken(token);
    const uid = decodedToken.uid;

    const snap = await adminDb
      .collection("groups")
      .where("memberUids", "array-contains", uid)
      .get();

    const groups: Group[] = await Promise.all(
      snap.docs.map(async (doc) => {
        const data = doc.data();
        const memberUids: string[] = data.memberUids || [];
        const ghostMembers = data.ghostMembers || [];

        const [txSnap, stSnap] = await Promise.all([
          doc.ref.collection("transactions").get(),
          doc.ref.collection("settlements").get(),
        ]);

        const transactions: GroupTransaction[] = txSnap.docs.map((d) => {
          const td = d.data();
          return {
            id: d.id,
            groupId: doc.id,
            description: td.description || "",
            category: td.category || "General",
            date: td.date,
            totalAmount: Number(td.totalAmount) || 0,
            paidBy: td.paidBy || "",
            splits: td.splits || [],
            createdAt: td.createdAt,
          };
        });

        const settlements: GroupSettlement[] = stSnap.docs.map((d) => {
          const sd = d.data();
          return {
            id: d.id,
            groupId: doc.id,
            fromMemberRef: sd.fromMemberRef || "",
            toMemberRef: sd.toMemberRef || "",
            amount: Number(sd.amount) || 0,
            date: sd.date,
            createdAt: sd.createdAt,
          };
        });

        const members: GroupMemberInfo[] = [
          ...memberUids.map((mUid) => ({
            id: mUid,
            name: mUid === uid ? "You" : mUid,
            isGhost: false,
          })),
          ...ghostMembers.map((gm: { ghostId: string; name: string }) => ({
            id: gm.ghostId,
            name: gm.name,
            isGhost: true,
          })),
        ];

        const balances = calculateMemberBalances(
          members,
          transactions,
          settlements
        );
        const myNetBalance =
          balances.find((b) => b.memberRef === uid)?.netBalance || 0;
        const totalSpend =
          Math.round(
            transactions.reduce((sum, t) => sum + t.totalAmount, 0) * 100
          ) / 100;

        return {
          id: doc.id,
          name: data.name || "Untitled Group",
          createdBy: data.createdBy,
          createdAt: data.createdAt?.toDate
            ? data.createdAt.toDate().toISOString()
            : data.createdAt,
          memberUids,
          ghostMembers,
          totalSpend,
          myNetBalance,
        };
      })
    );

    return NextResponse.json({ groups });
  } catch (error: any) {
    console.error("GET /api/groups error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch groups" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = authHeader.split("Bearer ")[1];
    const decodedToken = await adminAuth.verifyIdToken(token);
    const uid = decodedToken.uid;

    const body = await req.json();
    const { name, ghostNames = [] } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json({ error: "Group name is required" }, { status: 400 });
    }

    const ghostMembers = (Array.isArray(ghostNames) ? ghostNames : [])
      .filter((n: any) => typeof n === "string" && n.trim())
      .map((n: string) => ({
        ghostId: `ghost-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: n.trim(),
      }));

    const groupRef = adminDb.collection("groups").doc();
    const groupId = groupRef.id;

    // Generate unique 6-character uppercase invite code
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

    const newGroup = {
      name: name.trim(),
      createdBy: uid,
      createdAt: FieldValue.serverTimestamp(),
      memberUids: [uid],
      ghostMembers,
      inviteCode,
    };

    await groupRef.set(newGroup);

    // Save invite lookup
    await adminDb.collection("group_invites").doc(inviteCode).set({
      code: inviteCode,
      groupId,
      groupName: name.trim(),
      createdBy: uid,
      createdAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      group: {
        id: groupId,
        name: name.trim(),
        createdBy: uid,
        createdAt: new Date().toISOString(),
        memberUids: [uid],
        ghostMembers,
        inviteCode,
      },
    });
  } catch (error: any) {
    console.error("POST /api/groups error:", error);
    return NextResponse.json({ error: error.message || "Failed to create group" }, { status: 500 });
  }
}
