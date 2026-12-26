import type { Preview } from "@storybook/react-vite";

import "@workspace/design-system/styles/globals.css";
import "./fonts.css";

const preview: Preview = {
	parameters: {
		// A story that breaks an accessibility rule fails its test.
		a11y: { test: "error" },
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i,
			},
		},
		chromatic: {
			modes: {
				light: {
					theme: "light",
					className: "light",
				},
				dark: {
					theme: "dark",
					className: "dark",
				},
			},
		},
	},
};

export default preview;
