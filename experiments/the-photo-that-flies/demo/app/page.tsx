import Link from "next/link";
import { ViewTransition } from "react";

export default function GalleryPage() {
	return (
		<main>
			<h1>Gallery</h1>
			<Link href="/photo">
				<ViewTransition name="photo-1">
					<img className="thumbnail" src="/photo.svg" alt="A hill at sunset" />
				</ViewTransition>
			</Link>
		</main>
	);
}
