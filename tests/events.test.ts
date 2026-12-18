import { test } from "node:test";
import assert from "node:assert/strict";
import { campusDate, campusTimestamp, displayTime, parseEvent } from "../lib/events";

function form(overrides: Record<string, string> = {}) {
    const data = new FormData();
    const fields = { name: " Workshop ", date: "2027-01-10", start: "18:00", ...overrides };
    for (const [key, value] of Object.entries(fields)) data.set(key, value);
    return data;
}

test("minimal event requires no optional fields", () => {
    assert.deepEqual(parseEvent(form()).data, {
        name: "Workshop",
        date: "2027-01-10",
        start: "18:00",
        end: null,
        location: null,
        presenters: [],
        tags: [],
        link: null,
    });
});

test("normalizes presenters and selected tags", () => {
    const data = form({ presenters: " Pat, Alex, ,Pat ", tags: "Food Provided" });
    data.append("tags", "Members Only");
    const event = parseEvent(data).data;
    assert.deepEqual(event?.presenters, ["Pat", "Alex"]);
    assert.deepEqual(event?.tags, ["Food Provided", "Members Only"]);
});

test("rejects invalid dates, times, unsafe links and unknown tags", () => {
    for (const [key, value] of Object.entries({
        name: " ",
        date: "2027-02-29",
        start: "25:40",
        end: "17:59",
        link: "javascript:alert(1)",
        tags: "unknown",
    }))
        assert.equal(parseEvent(form({ [key]: value })).success, false, key);
});

test("uses the campus date and handles daylight saving time", () => {
    assert.equal(campusDate(new Date("2027-01-01T07:59Z")), "2026-12-31");
    assert.match(campusTimestamp("2027-01-10", "17:00:00"), /17:00:00.000-08:00$/);
    assert.match(campusTimestamp("2027-08-10", "17:00:00"), /17:00:00.000-07:00$/);
    assert.equal(displayTime("00:05:00"), "12:05 AM");
    assert.equal(displayTime("12:30:00"), "12:30 PM");
});
