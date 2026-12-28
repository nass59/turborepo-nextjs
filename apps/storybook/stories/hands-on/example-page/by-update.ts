import type { Add } from "./counter";

export const add: Add = (_count, setCount) => {
	setCount((latest) => latest + 1);
	setCount((latest) => latest + 1);
};
