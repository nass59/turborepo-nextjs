# Architecture Decision Records (ADRs)

This directory contains Architecture Decision Records for the turborepo-nextjs project. ADRs capture important architectural and technical decisions, providing context and reasoning for future reference.

## ADR List

| ADR | Title | Status | Date | Impact |
|-----|-------|--------|------|--------|
| [0001](0001-typescript-strict-mode.md) | Use TypeScript with Strict Mode | ✅ Accepted | 2025-01-25 | High |
| [0002](0002-turborepo-monorepo-management.md) | Use Turborepo for Monorepo Management | ✅ Accepted | 2025-01-25 | High |
| [0011](0011-adoption-of-data-a11y-attributes.md) | Adoption of `data-a11y` Attributes | ✅ Accepted | 2025-08-29 | Medium |
| [0012](0012-experiment-site-replaces-app-builder.md) | Replace the AI App Builder with a static Experiment site | ⛔ Superseded by 0022 | 2026-12-05 | High |
| [0013](0013-trace-driven-visualization.md) | Visualizations are driven by real Traces | ⛔ Superseded by 0022 | 2026-12-05 | High |
| [0014](0014-ai-drafted-human-merged.md) | AI drafts Experiments, a human merges them | ⛔ Superseded by 0022 | 2026-12-05 | High |
| [0015](0015-one-package-per-experiment.md) | One Turborepo package per Experiment | ⛔ Superseded by 0022 | 2026-12-05 | High |
| [0016](0016-vitest-and-one-generic-smoke-check.md) | Vitest for everything, one generic browser smoke check | ✅ Accepted | 2026-12-06 | Medium |
| [0017](0017-anatomy-house-style-for-visualizations.md) | Visualizations are drawn in the anatomy house style | ⛔ Superseded by 0022 | 2026-12-08 | High |
| [0019](0019-hands-on-format-replaces-steps.md) | A hands-on format replaces Steps | ⛔ Superseded by 0022 | 2026-12-26 | High |
| [0020](0020-few-design-choices-checked-by-lint.md) | Few design choices, checked by lint | ✅ Accepted | 2026-12-26 | High |
| [0021](0021-hands-on-kit-not-engine.md) | Hands-on pages are built from a kit, not run by an engine | ⛔ Superseded by 0022 | 2026-12-28 | High |
| [0022](0022-next-airlines-replaces-experiment-site.md) | Next Airlines, a concrete starter, replaces the Experiment site | ✅ Accepted | 2026-12-29 | High |

The ADRs superseded by 0022, and the archive below, will be removed with the code they describe. They stay at the `experiments-final` tag. Numbers are never reused, so the list will have gaps.

## Archive

Superseded ADRs, kept in [`archive/`](archive) for their history. Don't follow them. They keep their numbers, so a new ADR's number comes after the highest one in both folders.

| ADR | Title | Status | Date | Impact |
|-----|-------|--------|------|--------|
| [0003](archive/0003-biome-linting-formatting.md) | Use Biome for Linting and Formatting | ⛔ Superseded by Vite+ (#117) | 2025-01-25 | Medium |
| [0004](archive/0004-testing-strategy-proposal.md) | Choose Testing Strategy | ⛔ Superseded by 0016 | 2025-01-25 | High |
| [0005](archive/0005-database-selection-for-user-data.md) | Database Selection for User Data | ⛔ Superseded by 0012 | 2025-01-25 | High |
| [0006](archive/0006-authentication-flow-implementation.md) | Authentication Flow Implementation | ⛔ Superseded by 0012 | 2025-01-25 | High |
| [0007](archive/0007-error-handling-strategy.md) | Error Handling Strategy | ⛔ Superseded by 0012 | 2025-01-25 | High |
| [0008](archive/0008-state-management-strategy.md) | State Management Strategy | ⛔ Superseded by 0012 | 2025-01-25 | Medium |
| [0009](archive/0009-performance-monitoring-and-observability.md) | Performance Monitoring and Observability | ⛔ Superseded by 0012 | 2025-01-25 | High |
| [0010](archive/0010-api-design-standards.md) | API Design Standards | ⛔ Superseded by 0012 | 2025-01-25 | High |
| [0018](archive/0018-shared-software-factory-with-upgrade-prs.md) | Every Factory runs shared Stations, pinned and upgraded through a Gate | ⛔ Superseded by factory ADR 0012 | 2026-12-12 | High |

## ADR Statuses

- **✅ Accepted** - Decision has been made and implemented
- **🔄 Proposed** - Decision is proposed and under discussion
- **🚫 Deprecated** - Decision is no longer relevant
- **⛔ Superseded** - Decision has been replaced by a newer ADR or tool

## How to Use ADRs

### Creating a New ADR

1. **Copy the template:**
   ```bash
   cp docs/adr/template.md docs/adr/000X-your-decision-title.md
   ```

2. **Fill in the details:**
   - Context and problem statement
   - Decision drivers
   - Considered options
   - Decision outcome
   - Implementation details

3. **Update this index** with the new ADR

### ADR Lifecycle

1. **Proposed** - Initial ADR creation for discussion
2. **Accepted** - Decision approved and ready for implementation
3. **Implemented** - Decision has been implemented
4. **Deprecated** - Decision is no longer relevant
5. **Superseded** - Replaced by a newer decision, and moved to `archive/`

### When to Create an ADR

Create an ADR when making decisions about:

- **Architecture**: System design, patterns, frameworks
- **Technology Choices**: Languages, libraries, tools
- **Development Practices**: Coding standards, workflows
- **Infrastructure**: Deployment, monitoring, security
- **API Design**: Interface design, data formats
- **Performance**: Optimization strategies, trade-offs

### ADR Best Practices

1. **Be Specific**: Focus on one decision per ADR
2. **Explain Why**: Include reasoning and trade-offs
3. **Include Context**: Describe the situation that led to the decision
4. **Consider Alternatives**: List other options considered
5. **Think About AI**: Include AI context for better understanding
6. **Keep Updated**: Update status as decisions evolve

## Benefits for AI Development

ADRs help AI tools by:

1. **Context Understanding**: Provides reasoning behind code structure
2. **Decision History**: Shows evolution of architectural thinking
3. **Pattern Recognition**: Establishes consistent decision-making patterns
4. **Risk Assessment**: Documents known trade-offs and limitations
5. **Future Planning**: Guides similar future decisions

## Resources

- [ADR GitHub Organization](https://adr.github.io/)
- [Architecture Decision Records Tutorial](https://github.com/joelparkerhenderson/architecture-decision-record)
- [ADR Tools](https://github.com/npryce/adr-tools)

## Contributing

When contributing to this project:

1. Review existing ADRs to understand architectural decisions
2. Create new ADRs for significant changes
3. Update ADR status when implementing decisions
4. Reference relevant ADRs in pull requests
