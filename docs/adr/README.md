# Architecture Decision Records (ADRs)

This directory contains Architecture Decision Records for the turborepo-nextjs project. ADRs capture important architectural and technical decisions, providing context and reasoning for future reference.

## ADR List

| ADR | Title | Status | Date | Impact |
|-----|-------|--------|------|--------|
| [0001](0001-typescript-strict-mode.md) | Use TypeScript with Strict Mode | ✅ Accepted | 2025-01-25 | High |
| [0002](0002-turborepo-monorepo-management.md) | Use Turborepo for Monorepo Management | ✅ Accepted | 2025-01-25 | High |
| [0011](0011-adoption-of-data-a11y-attributes.md) | Adoption of `data-a11y` Attributes | ✅ Accepted | 2025-08-29 | Medium |
| [0016](0016-vitest-and-one-generic-smoke-check.md) | Vitest for everything, one generic browser smoke check | ✅ Accepted | 2026-12-06 | Medium |
| [0020](0020-few-design-choices-checked-by-lint.md) | Few design choices, checked by lint | ✅ Accepted | 2026-12-26 | High |
| [0022](0022-next-airlines-replaces-experiment-site.md) | Next Airlines, a concrete starter, replaces the Experiment site | ✅ Accepted | 2026-12-29 | High |

The missing numbers are superseded ADRs, removed with the code they described. They are in [`docs/adr` at the `experiments-final` tag](https://github.com/nass59/turborepo-nextjs/tree/experiments-final/docs/adr). Numbers are never reused.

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
5. **Superseded** - Replaced by a newer decision, and removed with the code it describes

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
