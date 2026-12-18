"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ConvexError } from "convex/values";
import {
    client,
    accessRef,
    saveRef,
    removeRef,
    signInRef,
    signOutRef,
    boardConfigured,
    currentMember,
    sessionCookie,
} from "@/lib/board";
import { parseEvent } from "@/lib/events";

export async function signIn(form: FormData) {
    if (!boardConfigured()) return "Board login is unavailable.";
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const denied = "Check your credentials or ask a board admin for access.";
    try {
        const convex = client();
        const { tokens } = await convex.action(signInRef, {
            provider: "password",
            params: { email, password, flow: "signIn" },
        });
        if (!tokens) return denied;
        convex.setAuth(tokens.token);
        if (!(await convex.query(accessRef, {}))) {
            await convex.action(signOutRef, {});
            return denied;
        }
        (await cookies()).set(sessionCookie, tokens.token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/board",
            maxAge: 3600,
        });
    } catch {
        return denied;
    }
    redirect("/board");
}

export async function signOut() {
    const jar = await cookies();
    const token = jar.get(sessionCookie)?.value;
    jar.set(sessionCookie, "", { path: "/board", maxAge: 0 });
    if (token && boardConfigured())
        await client(token)
            .action(signOutRef, {})
            .catch(() => null);
    redirect("/board");
}

export async function publishEvent(form: FormData) {
    const member = await currentMember();
    if (!member) return "Board access required. Sign in again before publishing.";
    const result = parseEvent(form);
    if (!result.success) return result.error.issues[0].message;
    const id = String(form.get("id") ?? "");
    try {
        await member.mutation(saveRef, { ...(id && { id }), event: result.data });
    } catch (error) {
        return error instanceof ConvexError && typeof error.data === "string"
            ? error.data
            : "Could not publish the event. Please try again.";
    }
    redirect("/events");
}

export async function deleteEvent(id: string) {
    const member = await currentMember();
    if (!member) return "Sign in again before deleting.";
    try {
        await member.mutation(removeRef, { id });
    } catch {
        return "Could not delete this event.";
    }
    redirect("/board");
}
