import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference as ref } from "convex/server";
import { cookies } from "next/headers";
import type { ClubEvent } from "@/data/data";
import { campusDate } from "./events";

export type CalendarEvent = ClubEvent & { _id: string };
export const sessionCookie = "codebox-board";
export const boardConfigured = () => Boolean(process.env.CONVEX_URL);

export function client(token?: string) {
    const convex = new ConvexHttpClient(process.env.CONVEX_URL!, { logger: false });
    if (token) convex.setAuth(token);
    return convex;
}

export const signInRef = ref<
    "action",
    { provider: string; params: { email: string; password: string; flow: string } },
    { tokens?: { token: string } | null }
>("auth:signIn");
export const signOutRef = ref<"action">("auth:signOut");
export const accessRef = ref<"query", Record<string, never>, boolean>("calendar:access");
export const saveRef = ref<"mutation", { id?: string; event: ClubEvent }, string>(
    "calendar:save",
);
export const removeRef = ref<"mutation", { id: string }, null>("calendar:remove");
const listRef = ref<"query", { today: string }, CalendarEvent[]>("calendar:list");

export async function listEvents() {
    return client().query(listRef, { today: campusDate() });
}

export async function currentMember() {
    const token = (await cookies()).get(sessionCookie)?.value;
    if (!token || !boardConfigured()) return null;
    const convex = client(token);
    try {
        return (await convex.query(accessRef, {})) ? convex : null;
    } catch {
        return null;
    }
}
