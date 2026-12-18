import { boardConfigured, currentMember, listEvents } from "@/lib/board";
import { signOut } from "./actions";
import { BoardForm } from "./form";

export const metadata = {
    title: "Board",
    robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function BoardPage() {
    const member = await currentMember();
    return (
        <section className="mx-auto min-h-screen max-w-2xl px-6 pt-36 pb-24">
            <div className="flex items-center justify-between gap-4 text-white/70">
                <p className="text-sm uppercase tracking-widest">CodeBox Board</p>
                {member && (
                    <form action={signOut}>
                        <button className="underline underline-offset-4">Sign out</button>
                    </form>
                )}
            </div>
            <h1 className="mt-4 mb-8 text-5xl font-extrabold">
                {member ? "Manage events" : "Board sign in"}
            </h1>
            {boardConfigured() ? (
                <BoardForm events={member ? await listEvents() : null} />
            ) : (
                <p>Board login is currently unavailable.</p>
            )}
        </section>
    );
}
