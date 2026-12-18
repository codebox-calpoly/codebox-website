"use client";

import { useState, useTransition } from "react";
import { eventTags } from "@/data/data";
import type { CalendarEvent } from "@/lib/board";
import { publishEvent, signIn, deleteEvent } from "./actions";

const inputStyle = "mt-2 block w-full min-w-0 rounded-xl border border-white/25 bg-card p-3";

function EventFields({ item }: { item?: CalendarEvent }) {
    return (
        <>
            <input type="hidden" name="id" value={item?._id ?? ""} />
            <label>
                Event name
                <input
                    className={inputStyle}
                    name="name"
                    defaultValue={item?.name ?? ""}
                    required
                    maxLength={160}
                />
            </label>
            <fieldset className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <legend className="mb-3 text-white/60">Campus time (Pacific)</legend>
                <label className="col-span-2 sm:col-span-1">
                    Date
                    <input
                        className={inputStyle}
                        name="date"
                        defaultValue={item?.date ?? ""}
                        type="date"
                        required
                    />
                </label>
                <label>
                    Start
                    <input
                        className={inputStyle}
                        name="start"
                        defaultValue={item?.start ?? ""}
                        type="time"
                        required
                    />
                </label>
                <label>
                    End (optional)
                    <input
                        className={inputStyle}
                        name="end"
                        defaultValue={item?.end ?? ""}
                        type="time"
                    />
                </label>
            </fieldset>
            <label>
                Location (optional)
                <input
                    className={inputStyle}
                    name="location"
                    defaultValue={item?.location ?? ""}
                    maxLength={160}
                    placeholder="UU Plaza"
                />
            </label>
            <label>
                Presenters (optional)
                <input
                    className={inputStyle}
                    name="presenters"
                    defaultValue={item?.presenters?.join(", ") ?? ""}
                    placeholder="Separate names with commas"
                />
            </label>
            <label>
                RSVP link (optional)
                <input
                    className={inputStyle}
                    name="link"
                    defaultValue={item?.link ?? ""}
                    type="url"
                    pattern="https://.+"
                    maxLength={2048}
                    placeholder="https://"
                />
            </label>
            <fieldset className="flex flex-wrap gap-4">
                <legend className="mb-3">Tags (optional)</legend>
                {eventTags.map((tag) => (
                    <label key={tag} className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            name="tags"
                            value={tag}
                            defaultChecked={item?.tags?.includes(tag)}
                            className="size-4 accent-accent"
                        />
                        {tag}
                    </label>
                ))}
            </fieldset>
        </>
    );
}

export function BoardForm({ events }: { events: CalendarEvent[] | null }) {
    const signedIn = events !== null;
    const [id, setId] = useState("");
    const item = events?.find((event) => event._id === id);
    const [pending, startTransition] = useTransition();
    const [error, setError] = useState("");
    return (
        <>
            {events && (
                <div className="mb-8">
                    <label>
                        Calendar
                        <select
                            className={inputStyle}
                            value={id}
                            onChange={(e) => {
                                setId(e.target.value);
                                setError("");
                            }}
                        >
                            <option value="">New event</option>
                            {[...events].reverse().map((row) => (
                                <option key={row._id} value={row._id}>
                                    {row.date} · {row.name}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>
            )}
            <form
                key={item?._id ?? (signedIn ? "new" : "login")}
                method="post"
                className="grid gap-6 [color-scheme:dark]"
                onSubmit={(event) => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    setError("");
                    startTransition(async () => {
                        const message = signedIn
                            ? await publishEvent(form)
                            : await signIn(form);
                        if (message) setError(message);
                    });
                }}
            >
                {signedIn ? (
                    <EventFields item={item} />
                ) : (
                    <>
                        <label>
                            Email
                            <input
                                className={inputStyle}
                                type="email"
                                name="email"
                                autoComplete="email"
                                required
                            />
                        </label>
                        <label>
                            Password
                            <input
                                className={inputStyle}
                                type="password"
                                name="password"
                                autoComplete="current-password"
                                required
                            />
                        </label>
                    </>
                )}
                {error && (
                    <p role="alert" className="text-red-300">
                        {error}
                    </p>
                )}
                <button
                    disabled={pending}
                    className="justify-self-start rounded-full bg-accent px-8 py-3 font-bold hover:bg-accent-dark disabled:opacity-60"
                >
                    {pending
                        ? "Please wait…"
                        : item
                          ? "Save changes"
                          : signedIn
                            ? "Publish event"
                            : "Sign in"}
                </button>
                {item && (
                    <button
                        type="button"
                        disabled={pending}
                        className="justify-self-start text-red-300"
                        onClick={() => {
                            if (!confirm("Delete " + item.name + " from the public calendar?"))
                                return;
                            startTransition(async () => {
                                const message = await deleteEvent(item._id);
                                if (message) setError(message);
                                else setId("");
                            });
                        }}
                    >
                        Delete event
                    </button>
                )}
            </form>
        </>
    );
}
