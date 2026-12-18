import { test } from "node:test";
import assert from "node:assert/strict";
import { POST as interest } from "../app/api/interest/route";
import { POST as bootcamp } from "../app/api/bootcamp/route";

function request(fields: Record<string, string>, resume?: File) {
    const body = new FormData();
    for (const [key, value] of Object.entries(fields)) body.set(key, value);
    if (resume) body.set("resume", resume);
    return new Request("http://localhost/", { method: "POST", body });
}

const common = { fullName: "A Student", email: "student@example.org" };
const application = {
    ...common,
    yearInSchool: "First",
    major: "CS",
    whyInterested: "Practice",
};
const project = { ...common, githubUrl: "https://example.org/project" };

test("invalid uploads and links are rejected before forwarding", async () => {
    const file = new File(["test"], "resume.html", { type: "text/html" });
    assert.equal((await interest(request(application, file))).status, 400);
    assert.equal(
        (await bootcamp(request({ ...project, githubUrl: "javascript:void(0)" }))).status,
        400,
    );
});

test("Convex receives both validated forms and keeps the resume attached", async (t) => {
    process.env.CONVEX_SITE_URL = "https://example.convex.site";
    process.env.WEBSITE_INGEST_KEY = "test-only";
    const received: FormData[] = [];
    t.mock.method(globalThis, "fetch", async (url: URL, options: RequestInit) => {
        assert.equal(url.href, "https://example.convex.site/website/submissions");
        assert.equal(new Headers(options.headers).get("authorization"), "Bearer test-only");
        received.push(options.body as FormData);
        return Response.json({ created: true });
    });
    const file = new File(["sample"], "resume.pdf", { type: "application/pdf" });
    assert.equal((await interest(request(application, file))).status, 200);
    assert.equal((await bootcamp(request(project))).status, 200);
    assert.equal(received.length, 2);
    assert.equal(JSON.parse(String(received[0].get("data"))).kind, "interest");
    assert.equal(await (received[0].get("resume") as File).text(), "sample");
    assert.deepEqual(JSON.parse(String(received[1].get("data"))), {
        ...project,
        kind: "bootcamp",
        deployedUrl: "",
    });
    assert.notEqual(received[0].get("sourceId"), received[1].get("sourceId"));
    delete process.env.WEBSITE_INGEST_KEY;
    assert.equal((await bootcamp(request(project))).status, 502);
    assert.equal(received.length, 2);
});
