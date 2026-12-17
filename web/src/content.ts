// Every user-facing string lives here so wording can be edited in one place.
// Sentences with figures are templates: the numbers are always computed from the data.

import type { Nolan, Status } from "@/data/types";
import { formatNumber as n, formatShare } from "@/lib/format";

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);
const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const countWord = (count: number) => COUNT_WORDS[count] ?? n(count);

/** "99 in 100", "fewer than 1 in 100". Never rounds a partial share up to 100 or down to 0. */
export function inHundred(count: number, total: number): string {
  if (total <= 0 || count <= 0) return "0 in 100";
  if (count >= total) return "100 in 100";
  const per = (count / total) * 100;
  if (per < 1) return "fewer than 1 in 100";
  return `${Math.min(99, Math.round(per))} in 100`;
}

export const content = {
  site: {
    title: "Codes of conduct across UK public bodies",
    description:
      "Which code of conduct applies to each UK public body, and whether it covers the seven Nolan principles.",
    preparedFor:
      "Prepared for the UK Ethics and Integrity Commission by a UCL research team.",
    sampleBanner: "Sample data for design review. Not the register.",
    skipLink: "Skip to main content",
    loading: "Loading the register…",
    loadError: "The register could not be loaded. Please try again later.",
    navLabel: "Design directions",
    asOf: (asOf: string) => `Data as of: ${asOf}.`,
    notFoundTitle: "Page not found",
    notFoundBody: "The page you are looking for does not exist or has been moved.",
    errorTitle: "This page did not load",
    errorBody: "Something went wrong. Try again or go back to the start.",
    tryAgain: "Try again",
    goHome: "Go to the start page",
  },

  directions: {
    a: {
      letter: "A",
      title: "Look up a body",
      summary: "Search first: type the name of a public body to see which code applies to it.",
    },
    b: {
      letter: "B",
      title: "The codes",
      summary: "Code first: one table of every code, each opening the list of bodies it covers.",
    },
    c: {
      letter: "C",
      title: "The short report",
      summary: "Finding first: a two-minute briefing with the headline, charts and a sector table.",
    },
    d: {
      letter: "D",
      title: "Report with tabs",
      summary: "The recommended combination: the report as an overview, with the codes table and the body search in tabs.",
    },
  },
  directionLabel: (letter: string, title: string) => `Direction ${letter}: ${title}`,

  chooser: {
    heading: "Codes of conduct across UK public bodies",
    intro:
      "Structural directions for the same product, shown with the same data. Choose one to review.",
    listLabel: "Design directions",
  },

  review: {
    heading: "Review settings",
    hint: "These stay as you set them while you move between the directions.",
    showLinks: "Show links to codes",
    showRegister: "Show individual bodies",
  },

  // Placeholder wording: shown wherever body-level detail is switched off.
  registerHidden: "Body-level detail is held internally.",

  status: {
    shared: "Shared code",
    own: "Own code",
    none: "No code found",
    unchecked: "Not yet checked",
  } satisfies Record<Status, string>,

  nolanShort: {
    all: "All seven",
    some: "Some",
    none: "None",
    unmarked: "Not yet assessed",
  } satisfies Record<Nolan, string>,

  nolanWords: {
    all: "Covers all seven Nolan principles",
    some: "Covers some",
    none: "Covers none",
    unmarked: "Not yet assessed",
  } satisfies Record<Nolan, string>,

  kind: { shared: "Shared", own: "Own" },

  lookup: {
    intro: "Find a public body and see which code of conduct applies to it.",
    searchLabel: "Search for a public body by name",
    searchHint: "Start typing any part of the name.",
    clear: "Clear search",
    resultsHeading: "Results",
    resultsNone: "No bodies match. Check the spelling or remove a filter.",
    resultsCount: (shown: number, total: number) =>
      total > shown
        ? `Showing the first ${n(shown)} of ${n(total)} matching bodies. Refine your search to see the rest.`
        : `${n(total)} matching ${plural(total, "body", "bodies")}.`,
    filtersHeading: "Filter by category or status",
    categoryLabel: "Category",
    statusLabel: "Status",
    anyCategory: "All categories",
    anyStatus: "All statuses",
    categoryOption: (name: string, count: number) => `${name} (${n(count)})`,
    clearFilters: "Clear filters",
    panel: {
      category: "Category",
      code: "Code of conduct",
      nolan: "Nolan principles",
      link: "Link",
      sharedCode: (name: string) => `Covered by a shared code: ${name}`,
      ownCodeNamed: "Has its own code",
      sharedCodeUnknown: "Covered by a shared code",
      ownCodeUnknown: "Has its own code",
      noCode: "No published code found",
      unchecked: "Not yet checked",
      readCode: "Read the code",
      noLink: "No link to this code is recorded",
    },
    summary: {
      label: "The register in figures",
      total: "Bodies on the register",
      sharedShare: "Under a shared code",
      own: "Own codes",
      none: "No code found",
      unchecked: "Not yet checked",
    },
  },

  codes: {
    intro: "Every code of conduct on the register, and the bodies each one covers.",
    headline: (sharedBodies: number, sharedCodes: number, ownBodies: number) =>
      `${n(sharedBodies)} ${plural(sharedBodies, "body is", "bodies are")} covered by ${n(sharedCodes)} shared ${plural(sharedCodes, "code", "codes")}; ${n(ownBodies)} ${plural(ownBodies, "body has", "bodies have")} their own code.`,
    tabsLabel: "Views",
    tabCodes: "Codes",
    tabFind: "Find a body",
    tableCaption: "Codes of conduct",
    tableHeading: "All codes",
    columns: {
      name: "Code",
      kind: "Shared or own",
      sector: "Sector",
      bodies: "Bodies covered",
      nolan: "Nolan coverage",
      link: "Link",
    },
    sortBy: (column: string) => `Sort by ${column}`,
    filterNolan: "Nolan coverage",
    filterKind: "Shared or own",
    anyNolan: "Any coverage",
    anyKind: "Shared and own",
    shownCount: (shown: number, total: number) => `Showing ${n(shown)} of ${n(total)} codes.`,
    noCodes: "No codes match these filters.",
    linkText: "Read",
    linkLabel: (name: string) => `Read: ${name}`,
    noLink: "No link",
    detail: {
      back: "Back to all codes",
      bodiesHeading: "Bodies covered by this code",
      searchLabel: "Search within these bodies",
      count: (from: number, to: number, total: number) =>
        total === 0 ? "No bodies match." : `Showing ${n(from)} to ${n(to)} of ${n(total)} ${plural(total, "body", "bodies")}.`,
      columns: { name: "Body", category: "Category" },
      notFound: "This code is not on the register.",
      share: (covered: number, total: number) =>
        `This code covers ${formatShare(covered, total)} of all bodies on the register (${n(covered)} of ${n(total)}).`,
    },
  },

  pager: {
    label: "Pages",
    previous: "Previous",
    next: "Next",
    position: (page: number, pages: number) => `Page ${n(page)} of ${n(pages)}`,
  },

  report: {
    headline: (sharedShare: number, ownShare: number) => {
      const first =
        sharedShare >= 0.95
          ? "Almost every public body falls under a shared code."
          : sharedShare >= 0.5
            ? "Most public bodies fall under a shared code."
            : "Fewer than half of public bodies fall under a shared code.";
      const second = ownShare < 0.05 ? "Few write their own." : "Some write their own.";
      return `${first} ${second}`;
    },
    figures: (shared: number, own: number, total: number) =>
      `${inHundred(shared, total)} bodies are covered by a shared code; ${inHundred(own, total)} publish their own.`,
    basis: (total: number, asOf: string) => `Based on ${n(total)} bodies on the register. Data as of: ${asOf}.`,
    statusHeading: "Bodies by status",
    sectorHeading: "Sectors",
    sectorCaption: "Bodies, main shared code and own codes, by sector",
    sectorColumns: {
      sector: "Sector",
      bodies: "Bodies",
      mainCode: "Main shared code",
      nolan: "Nolan coverage of that code",
      own: "Own codes",
    },
    noMainCode: "None",
    notApplicable: "Not applicable",
    howHeading: "How to read this",
    caveats: [
      "A shared code being available is not proof that a body has formally adopted it.",
      "'No code found' means none was found on a search, not that none exists.",
      "Nolan coverage is assessed per code as all, some or none, not principle by principle.",
    ],
    searchHeading: "Look up a body",
    searchLink: "Search the register for a body",
    tabsLabel: "Sections of the report",
    tabOverview: "Overview",
  },

  charts: {
    showTable: "Show as table",
    countAndShare: (count: number, total: number) => `${n(count)} (${formatShare(count, total)})`,
    scaleNote: "The smallest groups are drawn slightly wider than their true share so they can be seen.",
    columns: {
      code: "Code",
      kind: "Shared or own",
      sector: "Sector",
      bodies: "Bodies",
      share: "Share of all bodies",
      nolan: "Nolan coverage",
      ownCodes: "Own codes",
    },
    reach: {
      title: "Which codes cover the most bodies?",
      takeaway: (k: number, covered: number, total: number) =>
        `${countWord(k)} ${plural(k, "code covers", "codes cover")} ${formatShare(covered, total)} of bodies.`,
      noTakeaway: (threshold: number) => `No group of codes covers ${Math.round(threshold * 100)}% of bodies.`,
      note: (shown: number, all: number) =>
        `${shown < all ? `The ${n(shown)} largest of ${n(all)} shared codes` : `All ${n(all)} shared ${plural(all, "code", "codes")}`}. Each bar is coloured by the Nolan coverage named beneath the code.`,
    },
    treemap: {
      title: "How is the register divided between codes?",
      takeaway: (largest: string, covered: number, total: number, ownCodes: number, ownBodies: number) =>
        `${largest} covers ${formatShare(covered, total)} of bodies; the ${n(ownCodes)} own ${plural(ownCodes, "code", "codes")} together cover ${formatShare(ownBodies, total)}.`,
      empty: "No body on the register is covered by a code.",
      label: (codes: number, bodies: number) =>
        `Treemap of ${n(codes)} shared ${plural(codes, "code", "codes")} and the own codes, sized by the ${n(bodies)} bodies they cover. The same figures are in the table below.`,
      ownLabel: (codes: number) => `Treemap of the ${n(codes)} own ${plural(codes, "code", "codes")}, one rectangle each.`,
      cell: (name: string, count: number, total: number) =>
        `${name}: ${n(count)} ${plural(count, "body", "bodies")} (${formatShare(count, total)})`,
      ownBlock: (codes: number) => `Own codes (${n(codes)})`,
      showOwn: (codes: number) => `Show the ${n(codes)} own ${plural(codes, "code", "codes")}`,
      hideOwn: "Hide the own codes",
      ownHeading: "Own codes, one rectangle per code",
      note: (noCode: number) =>
        `Rectangles too small to label are listed in the table.${noCode > 0 ? ` ${n(noCode)} ${plural(noCode, "body", "bodies")} with no code on the register ${plural(noCode, "is", "are")} not shown.` : ""}`,
    },
    own: {
      title: "Where do bodies write their own code, and how complete is it?",
      takeaway: (sector: string, inSector: number, total: number, allSeven: number) =>
        `${sector} has the most own codes (${n(inSector)} of ${n(total)}). ${n(allSeven)} of the ${n(total)} cover all seven Nolan principles.`,
      empty: "No body on the register has its own code.",
    },
    nolan: {
      title: "How many bodies are covered by a code with all seven Nolan principles?",
      takeaway: (allSeven: number, unmarked: number, total: number) =>
        `${n(allSeven)} ${plural(allSeven, "body", "bodies")} (${formatShare(allSeven, total)}) ${plural(allSeven, "is", "are")} covered by a code with all seven.${unmarked > 0 ? ` ${n(unmarked)} ${plural(unmarked, "body", "bodies")} (${formatShare(unmarked, total)}) ${plural(unmarked, "sits", "sit")} under a code that has not yet been assessed.` : ""}`,
      coverage: "Coverage of applicable code",
      noCode: "No code found or not yet checked",
      noCodeNote: (count: number, total: number) =>
        `${n(count)} ${plural(count, "body", "bodies")} (${formatShare(count, total)}) ${plural(count, "has", "have")} no code found or ${plural(count, "is", "are")} not yet checked, and ${plural(count, "is", "are")} not in the bars.`,
    },
    sectors: {
      title: "How does each sector compare?",
      takeaway: (sector: string, shared: number, bodies: number) =>
        `${sector} has the lowest share of bodies under a shared code (${formatShare(shared, bodies)}).`,
      takeawayOverall: (shared: number, bodies: number) =>
        `${formatShare(shared, bodies)} of bodies are under a shared code.`,
      all: "All sectors",
      other: "Other sectors",
      otherSummary: (count: number, threshold: number) =>
        `Other sectors: ${n(count)} ${plural(count, "sector", "sectors")} with fewer than ${n(threshold)} bodies`,
      otherItem: (sector: string, bodies: number) => `${sector}: ${n(bodies)}`,
    },
  },
};
