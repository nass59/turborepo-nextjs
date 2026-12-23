import { ViewTransition } from "react";

export default function PhotoPage() {
	return (
		<main>
			<h1>A hill at sunset</h1>
			<ViewTransition name="photo-1">
				<img className="large" src="/photo.svg" alt="A hill at sunset" />
			</ViewTransition>
		</main>
	);
}
