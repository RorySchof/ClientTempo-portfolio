# Disclosure

This repository is a public engineering portfolio for ClientTempo. The commercial product and its production source remain private.

## Purpose of the split

ClientTempo is a live SaaS product. Publishing the production implementation would make the commercial system easier to copy and would expose operational detail that belongs in a private codebase.

The portfolio is meant to show that I designed, built, deployed, and operate the product. It includes inspectable production-derived frontend examples, adapted backend examples, and architecture notes. The private production source is not included.

## What this repository includes

- A high-level description of the live product
- The public technology stack
- Architecture and interaction of major components
- An engineering case study covering authentication, billing, usage, AI workflows, email intake, and operation
- Inspectable frontend source examples derived from production ClientTempo work
- Adapted backend examples for retry-safe events, metered requests, and structured-output validation
- Tests for those adapted backend examples
- An accurate statement of current testing status
- License and notice terms for this showcase

## What stays private

The production application remains in a private repository. This showcase does not publish proprietary implementation, private configuration, or unreleased work.

That includes material that would reveal how the commercial system is built internally, even if a high-level description of the same capability appears here.

## How to read the public documents

The architecture and case study describe responsibilities, constraints, and decisions. They are not a specification for rebuilding ClientTempo.

If a detail is omitted, that is intentional. Absence from this repository does not mean the production system lacks that behavior.

## Product access

The live product is available at:

- Website: [https://www.clienttempo.com/](https://www.clienttempo.com/)
- Application: [https://app.clienttempo.com](https://app.clienttempo.com)

Using the product is the supported way to evaluate ClientTempo as software. This repository is the supported way to evaluate the engineering story behind it. The frontend examples are inspectable source, not a runnable reconstruction of the product.

## License

Publication of these materials does not grant permission to reproduce or commercially exploit ClientTempo. See [LICENSE.md](../LICENSE.md) and [NOTICE.md](../NOTICE.md).
