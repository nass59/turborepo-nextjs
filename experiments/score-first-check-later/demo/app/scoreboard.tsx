"use client";

import { startTransition, useOptimistic, useState } from "react";
import { recordGoal } from "./actions";

export function Scoreboard() {
	const [goals, setGoals] = useState(0);
	const [shown, addGoal] = useOptimistic(goals, (score, scored: number) => score + scored);
	const [call, setCall] = useState("");

	async function shoot(form: FormData) {
		addGoal(1);
		const result = await recordGoal(form.get("offside") === "on");
		startTransition(() => {
			setCall(result.call);

			if (result.ok) {
				setGoals((score) => score + 1);
			}
		});
	}

	return (
		<form action={shoot}>
			<output id="score" data-pending={shown !== goals}>
				{shown}
			</output>
			<p id="call">{call}</p>
			<label>
				<input type="checkbox" name="offside" /> Make this one offside
			</label>
			<button type="submit">Shoot</button>
		</form>
	);
}
