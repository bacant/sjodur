# ADR-0010: Modular monolith with Spring Modulith for the backend

- **Status:** proposed
- **Date:** 2026-12-29
- **Deciders:** project maintainers
- **Related:** ADR-0004, ADR-0005, ADR-0008, [feature catalog](../design/features.md)

## Context and problem statement

The feature catalog divides the backend into ten modules, from `household` and `ledger` to `simulation` and `banking`. ADR-0008 assumes that they run as one program on one database, but no record explains that choice. This record decides how the modules are deployed and how their boundaries are kept.

## Decision drivers

- A ledger write must be one local database transaction (ADR-0008)
- Self-hosting must stay simple: each additional service is one more thing to operate
- Household scale: tens of writes per second at most
- `simulation` and `banking` can become separate services later, without rewriting the ledger

## Considered options

1. Monolith without enforced boundaries
2. Modular monolith with boundaries verified by Spring Modulith
3. One service per module

## Decision

We chose **option 2, a modular monolith with Spring Modulith**, because it keeps local transactions and a single deployment, and still makes a later split possible.

- The backend is one Spring Boot application with one PostgreSQL database.
- Each module is a package directly below `io.sjodur` and owns its tables. No module reads or writes the tables of another.
- Modules talk through application events, or through the public types of another module.
- A test runs the verification of Spring Modulith, so a violated boundary fails the build.

## Consequences

**Good**

- A ledger write, its audit record and its event commit together, without a distributed protocol
- One backend to deploy, monitor and back up
- Boundaries are checked in CI instead of only in reviews

**Bad / accepted trade-offs**

- All modules scale and fail together; a long simulation competes with the ledger for memory and processor time
- Consumers of events see changes with a delay (ADR-0008)
- Spring Modulith is one more dependency that must keep pace with Spring Boot

## Pros and cons of the options

### Monolith without enforced boundaries

- Good: no additional dependency and no rules to learn
- Bad: dependencies between features grow unnoticed and make a later split expensive

### Modular monolith

- Good: local transactions, one deployment and verified boundaries
- Bad: discipline is needed for events and table ownership

### One service per module

- Good: modules scale, fail and are released independently
- Bad: workflows across modules need sagas, and self-hosting means operating many services

## More information

- Spring Modulith is not yet a dependency of the backend. It arrives with the first business module.
- Revisit this decision when `simulation` or `banking` needs its own scaling or release cycle.
- Spring Modulith: <https://spring.io/projects/spring-modulith>
