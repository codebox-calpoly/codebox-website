import { TZDate } from "@date-fns/tz";
import { z } from "zod";
import { eventTags } from "@/data/data";

const zone = "America/Los_Angeles";

export function campusDate(now = new Date()) {
    return new TZDate(now, zone).toISOString().slice(0, 10);
}

export function campusTimestamp(date: string, time: string) {
    const [year, month, day] = date.split("-").map(Number);
    const [hour, minute] = time.split(":").map(Number);
    return new TZDate(year, month - 1, day, hour, minute, zone).toISOString();
}

export function displayTime(time: string) {
    const [hours, minutes] = time.split(":");
    return `${Number(hours) % 12 || 12}:${minutes} ${Number(hours) < 12 ? "AM" : "PM"}`;
}

const clock = z.iso.time({ precision: -1 });
export const eventInput = z
    .object({
        name: z.string().trim().min(1).max(160),
        date: z.iso.date(),
        start: clock,
        end: clock.nullable(),
        location: z.string().trim().max(160).nullable(),
        presenters: z.array(z.string().max(80)).max(20),
        tags: z.array(z.enum(eventTags)).max(eventTags.length),
        link: z
            .url({ protocol: /^https$/, normalize: true })
            .max(2048)
            .nullable(),
    })
    .refine((e) => !e.end || e.end > e.start, {
        message: "End time must be after the start time.",
    });

export function parseEvent(form: FormData) {
    const presenters = String(form.get("presenters") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    return eventInput.safeParse({
        name: form.get("name"),
        date: form.get("date"),
        start: form.get("start"),
        end: form.get("end") || null,
        location: form.get("location") || null,
        presenters: [...new Set(presenters)],
        tags: [...new Set(form.getAll("tags"))],
        link: form.get("link") || null,
    });
}
