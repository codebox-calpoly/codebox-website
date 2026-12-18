import type { Metadata } from "next";

import { Events } from "@/components/sections/Events";
import { archivedEvents, type ClubEvent } from "@/data/data";
import { boardConfigured, listEvents } from "@/lib/board";
import { campusTimestamp } from "@/lib/events";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: "Events",
    description:
        "Upcoming CodeBox events — club chats, fairs, and interest meetings.",
    alternates: { canonical: "/events" },
};

function eventList(items: ClubEvent[]) {
    return {
        "@context": "https://schema.org",
        "@type": "ItemList",
        itemListElement: items.map((event, i) => {
            return {
                "@type": "ListItem",
                position: i + 1,
                item: {
                    "@type": "Event",
                    name: event.name,
                    ...(event.link && { url: event.link }),
                    startDate: campusTimestamp(event.date, event.start),
                    ...(event.end && {
                        endDate: campusTimestamp(event.date, event.end),
                    }),
                    eventAttendanceMode:
                        "https://schema.org/OfflineEventAttendanceMode",
                    eventStatus: "https://schema.org/EventScheduled",
                    location: {
                        "@type": "Place",
                        name: event.location
                            ? `${event.location}, Cal Poly`
                            : "California Polytechnic State University",
                        address: {
                            "@type": "PostalAddress",
                            addressLocality: "San Luis Obispo",
                            addressRegion: "CA",
                            addressCountry: "US",
                        },
                    },
                    organizer: {
                        "@type": "Organization",
                        name: "CodeBox",
                        url: "https://codebox.so",
                    },
                    ...(event.presenters?.length && {
                        performer: event.presenters.map((name) => ({
                            "@type": "Person",
                            name,
                        })),
                    }),
                },
            };
        }),
    };
}

export default async function Page() {
    const items = boardConfigured() ? await listEvents() : archivedEvents;
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(eventList(items)).replace(/</g, "\\u003c"),
                }}
            />
            <Events events={items} />
        </>
    );
}
