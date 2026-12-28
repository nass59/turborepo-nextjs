import type { Add } from "./counter";

export const add: Add = (count, setCount) => {
	setCount(count + 1);
	setCount(count + 1);
	setCount(count + 1);
};
