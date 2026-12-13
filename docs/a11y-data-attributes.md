## Accessibility Data Attributes (`data-a11y`)

Stable, semantic hooks on the page's landmarks ([ADR 0011](adr/0011-adoption-of-data-a11y-attributes.md)), for accessibility audits, test selectors and debugging. They survive restyling and copy changes, unlike class names and visible text, and unlike `data-testid` they mean something outside tests.

### Naming

- A kebab-case semantic label, such as `main` or `skip-link`.
- Only on structural landmarks, grouped interactive regions or singleton utility elements. Never on every button.
- Never presentation (colors, spacing) or user data, and never used for styling.
- One meaning per value: don't reuse a value on unrelated elements.

### Registry

| Value       | Element                                | Set in                                 |
| ----------- | -------------------------------------- | -------------------------------------- |
| `app-root`  | `<body>`                               | `apps/web/app/layout.tsx`              |
| `main`      | `<main id="main-content">`             | `apps/web/app/layout.tsx`              |
| `skip-link` | The "Skip to main content" anchor      | `apps/web/components/a11y-skip-link.tsx` |

### Adding a value

1. Is the element a landmark or a reusable interactive group? If not, skip it.
2. Can an existing value cover it? Prefer reuse.
3. Will it stay stable when the wording changes?
4. Add it to the registry above in the same pull request.

To rename a value, add the new one next to the old, move the selectors that use it, then remove the old one.

### Example

```ts
// Prefer a role when one fits; fall back to the landmark hook.
const main = page.locator('[data-a11y="main"]');
await expect(main).toBeVisible();
```
