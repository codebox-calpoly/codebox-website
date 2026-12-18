import { NextResponse } from "next/server";

export async function submitToConvex(data: Record<string, string | string[]>, resume?: File) {
    const key = process.env.WEBSITE_INGEST_KEY;
    const form = new FormData();
    form.set("sourceId", crypto.randomUUID());
    form.set("submittedAt", String(Date.now()));
    form.set("data", JSON.stringify(data));
    if (resume) form.set("resume", resume);
    try {
        if (!key) throw new Error("Missing ingestion key");
        const response = await fetch(
            new URL("/website/submissions", process.env.CONVEX_SITE_URL),
            {
                method: "POST",
                headers: { Authorization: "Bearer " + key },
                body: form,
                redirect: "error",
            },
        );
        if (!response.ok || !(await response.json()).created)
            throw new Error("Submission failed");
        return NextResponse.json({ ok: true });
    } catch {
        return NextResponse.json(
            { error: "We could not save your submission. Please try again." },
            { status: 502 },
        );
    }
}
