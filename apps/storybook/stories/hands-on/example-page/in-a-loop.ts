import type { Add } from "./counter";

export const add: Add = (count, setCount) => {
	for (let times = 0; times < 2; times++) {
		setCount(count + 1);
	}
};
