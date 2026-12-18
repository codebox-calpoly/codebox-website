import { createClient } from "@supabase/supabase-js";

for (const name of [
    "SUPABASE_URL",
    "SUPABASE_SERVICE_ROLE_KEY",
    "CONVEX_SITE_URL",
    "WEBSITE_INGEST_KEY",
]) {
    if (!process.env[name]) throw new Error("Missing " + name);
}
const destination = new URL("/website/submissions", process.env.CONVEX_SITE_URL);
if (
    destination.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(destination.hostname)
)
    throw new Error("Use HTTPS.");
const write = process.argv.includes("--apply");
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
});
console.log(
    write ? "Importing" : "Dry run",
    new URL(process.env.SUPABASE_URL).host,
    "→",
    destination.host,
);

for (const kind of ["interest", "bootcamp"]) {
    let cursor;
    const stats = { rows: 0, resumes: 0, created: 0, existing: 0 };
    while (true) {
        let query = supabase
            .from(kind + "_submissions")
            .select("*")
            .order("id")
            .limit(100);
        if (cursor) query = query.gt("id", cursor);
        const { data, error } = await query;
        if (error) throw error;
        if (!data.length) break;
        for (const row of data) {
            cursor = row.id;
            stats.rows++;
            if (row.resume_path) stats.resumes++;
            if (!write) continue;
            const common = { kind, fullName: row.full_name, email: row.email };
            const fields =
                kind === "bootcamp"
                    ? {
                          ...common,
                          githubUrl: row.github_url,
                          deployedUrl: row.deployed_url ?? "",
                      }
                    : {
                          ...common,
                          phone: row.phone ?? "",
                          linkedinOrGithub: row.linkedin_or_github ?? "",
                          yearInSchool: row.year_in_school,
                          major: row.major,
                          experienceLevel: row.experience_level ?? "",
                          interestAreas: row.interest_areas ?? [],
                          whyInterested: row.why_interested,
                          heardAbout: row.heard_about ?? "",
                          questions: row.questions ?? "",
                      };
            const body = new FormData();
            body.set("sourceId", kind + ":" + row.id);
            body.set("submittedAt", String(Date.parse(row.created_at)));
            body.set("data", JSON.stringify(fields));
            if (row.resume_path) {
                const result = await supabase.storage.from("resumes").download(row.resume_path);
                if (result.error) throw new Error("Could not download resume for " + row.id);
                body.set("resume", result.data, "resume");
            }
            const response = await fetch(destination, {
                method: "POST",
                body,
                headers: { Authorization: "Bearer " + process.env.WEBSITE_INGEST_KEY },
                redirect: "error",
            });
            if (!response.ok)
                throw new Error(
                    "Import failed for " + row.id + " (HTTP " + response.status + ")",
                );
            const { created } = await response.json();
            if (typeof created !== "boolean") throw new Error("Unexpected response");
            if (created) stats.created++;
            else stats.existing++;
        }
        console.log(kind, stats);
    }
    console.log("Complete", kind, stats);
}
