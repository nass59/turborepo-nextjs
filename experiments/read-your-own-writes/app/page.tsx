import { cacheTag, revalidateTag, updateTag } from "next/cache";
import { connection } from "next/server";
import { Suspense } from "react";
import { type Club, readRegister, signUp } from "./register";

async function sheet(club: Club) {
	"use cache";
	cacheTag(club);

	return readRegister(club);
}

async function joinChess(form: FormData) {
	"use server";
	signUp("chess", form.get("name"));
	revalidateTag("chess", "max");
}

async function joinDrama(form: FormData) {
	"use server";
	signUp("drama", form.get("name"));
	updateTag("drama");
}

export default function Page() {
	return (
		<main>
			<form action={joinChess} id="join-chess">
				<input name="name" />
				<button type="submit">Join the chess club</button>
			</form>
			<form action={joinDrama} id="join-drama">
				<input name="name" />
				<button type="submit">Join the drama club</button>
			</form>
			<Suspense fallback={<p>Reading the board…</p>}>
				<Board />
			</Suspense>
		</main>
	);
}

async function Board() {
	await connection();
	const [chess, drama] = await Promise.all([sheet("chess"), sheet("drama")]);

	return (
		<>
			<Sheet club="chess" names={chess} />
			<Sheet club="drama" names={drama} />
		</>
	);
}

function Sheet({ club, names }: { club: Club; names: string[] }) {
	return (
		<ol id={club}>
			{names.map((name, i) => (
				<li key={`${i}-${name}`}>{name}</li>
			))}
		</ol>
	);
}
