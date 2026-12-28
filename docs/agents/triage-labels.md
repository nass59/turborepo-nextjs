# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ---------------------------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  |
| `ready-for-human`          | `ready-for-human`    | Requires human implementation            |
| `wontfix`                  | `wontfix`            | Will not be actioned                     |

`triage-proposed` is not a triage role: the Source triage workflow adds it to each issue that has the agent's proposal comment (the agent, following `.claude/skills/source-triage`, only comments), and the issue keeps `needs-triage` until the maintainer confirms.

`brief` is not a triage role either: with `ready-for-agent` and `factory`, it sends a ticket the maintainer wrote straight to implement, with its text as the brief. Only the maintainer adds it, to a ticket that says everything implement needs. Read a slice the factory created before adding it.

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

Edit the right-hand column to match whatever vocabulary you actually use.
