# How the register was built

Correct as of {{asOf}}.

## Source

The register is a single spreadsheet kept by the research team, with one row per public body ({{bodies}} rows in this release). For each body the team recorded its name, its sector, the code of conduct that applies to it, a link to that code, and whether the code covers the seven Nolan principles. The team recorded and reviewed these entries by hand. Earlier automated collection from bodies' websites (September and October 2026) was replaced by this hand-checked spreadsheet in December 2026.

## From spreadsheet to dashboard

The conversion (`scripts/master-to-dashboard.py`) reads the spreadsheet as it is and never changes it. Its rules:

- **Shared or own code.** Bodies recorded with the same code name and the same link are grouped. A group of two or more bodies is a shared code; a group of one is that body's own code. This release has {{sharedCodes}} shared codes and {{own}} own codes.
- **No code.** A row recorded as "No code located" counts as no code found ({{none}} bodies). A row with no code recorded counts as not yet checked ({{unchecked}} bodies).
- **Nolan principles.** Each row is marked as covering all seven principles, some, or none. A shared code takes the mark its bodies share; if they disagree, the most common mark is used and the disagreement is listed in the checks.
- **Sectors.** Different spellings of the same sector are merged into the most common spelling.

Every case where the conversion had to make a choice is listed in the conversion report that comes with each release.

## Checks

Each release runs `scripts/check-master.py`, which lists, one row per problem: duplicate and near-duplicate bodies, conflicting Nolan marks, shared codes without a Nolan mark, own codes without a link, links to files on a personal computer, sectors spelt in more than one way and, when requested, links that no longer work.

## Release settings

This release: design `{{options.design}}`, links to codes {{options.links}}, individual bodies {{options.bodies}}, published under `{{options.base}}`.
