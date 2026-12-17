import type { Body, Code, Nolan, Register, Status } from "./types";

// Deterministic sample register (fixed seed) shaped exactly like the real dataset.
// Body names and own codes are fictional. Shared codes are real public documents.

const SEED = 20261216;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = () => number;

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

/** `count` distinct names drawn from `pool`; numbered once the pool runs out. */
function takeNames(pool: readonly string[], count: number, rng: Rng): string[] {
  const order = shuffle(pool, rng);
  return Array.from({ length: count }, (_, i) => {
    const base = order[i % order.length] as string;
    const round = Math.floor(i / order.length);
    return round === 0 ? base : `${base} ${round + 1}`;
  });
}

function cross(a: readonly string[], b: readonly string[], join: (x: string, y: string) => string) {
  return a.flatMap((x) => b.map((y) => join(x, y)));
}

const pad = (n: number) => String(n).padStart(4, "0");

const PLACES = [
  "Ashford", "Brookfield", "Carrowby", "Dunmere", "Elmstead", "Fenwick", "Garthorpe",
  "Hollinbrook", "Ivystone", "Kelbrook", "Langmere", "Marlow End", "Netherby", "Oakhurst",
  "Penhallow", "Quarrington", "Redmarsh", "Stanbury", "Thornley", "Underwood", "Vale Royal",
  "Westcombe", "Yarrowby", "Alderfield", "Birchmoor", "Coldwell", "Deepdale", "Eastcote",
  "Foxley", "Greenhythe", "Harrow End", "Kingsmere", "Longstone", "Millbrook", "Northcote",
  "Orchardleigh", "Pinewell", "Ravensmoor", "Southmere", "Tidewell",
];
const MODIFIERS = ["", "North ", "South ", "East ", "West ", "Upper ", "Lower ", "Great ", "Little "];
const WELSH_PLACES = [
  "Aberwen", "Brynmor", "Cwmglas", "Dolwen", "Glanafon", "Llanwen", "Maesglas", "Penrhos",
  "Trefor", "Ynysfach",
];
const SCOTTISH_PLACES = ["Glenbrae", "Inverloch", "Strathmuir", "Kirkhaven", "Balmore", "Dunross"];
const NI_PLACES = ["Ballymore", "Glenreagh", "Lisnaree", "Carrickbeg", "Dromore Vale", "Tullyvar"];
const TOPICS = [
  "Coastal Paths", "Public Clocks", "Allotments", "Street Lighting", "Canal Heritage",
  "Weather Records", "Lighthouses", "Archive Standards", "Public Benches", "Hedgerows",
  "Tidal Data", "Postal History", "Bridges", "Map Making", "Urban Trees", "Bell Ringing",
  "Ferry Services", "Public Libraries", "Sundials", "Footpaths",
];

type SharedCode = Omit<Code, "bodies" | "kind">;

const SHARED: SharedCode[] = [
  {
    id: "dfe-schools",
    name: "National guidance for schools (Department for Education)",
    short: "DfE schools guidance",
    url: "https://www.gov.uk/government/publications/maintained-schools-governance-guide",
    nolan: "all",
    sector: "Education",
  },
  {
    id: "lga-model",
    name: "Local Government Association Model Councillor Code of Conduct",
    short: "LGA Model Code",
    url: "https://www.local.gov.uk/publications/local-government-association-model-councillor-code-conduct-2020",
    nolan: "unmarked",
    sector: "Council (England)",
  },
  {
    id: "wales-order",
    name: "The Conduct of Members (Principles) (Wales) Order",
    short: "Wales Principles Order",
    url: "https://www.legislation.gov.uk/wsi/2001/2276/contents/made",
    nolan: "unmarked",
    sector: "Welsh council",
  },
  {
    id: "nhs-business-conduct",
    name: "NHS Standards of Business Conduct",
    short: "NHS Business Conduct",
    url: "https://www.england.nhs.uk/publication/standards-of-business-conduct-policy/",
    nolan: "all",
    sector: "Health and social care",
  },
  {
    id: "cabinet-office-board",
    name: "Cabinet Office Code of Conduct for Board Members of Public Bodies",
    short: "Cabinet Office Board Code",
    url: "https://www.gov.uk/government/publications/code-of-conduct-for-board-members-of-public-bodies",
    nolan: "all",
    sector: "Advisory/regulatory",
  },
  {
    id: "civil-service-code",
    name: "Civil Service Code",
    short: "Civil Service Code",
    url: "https://www.gov.uk/government/publications/civil-service-code/the-civil-service-code",
    nolan: "all",
    sector: "Central bodies (mixed)",
  },
  {
    id: "policing-ethics",
    name: "College of Policing Code of Ethics",
    short: "Policing Code of Ethics",
    url: "https://www.college.police.uk/ethics/code-of-ethics",
    nolan: "some",
    sector: "Police",
  },
  {
    id: "nfcc-core",
    name: "NFCC Core Code of Ethics",
    short: "NFCC Core Code",
    url: "https://nfcc.org.uk/our-services/people-programme/core-code-of-ethics/",
    nolan: "all",
    sector: "Fire",
  },
  {
    id: "scotland-councillors",
    name: "Code of Conduct for Councillors (Scotland)",
    short: "Scotland Councillors' Code",
    url: "https://www.gov.scot/publications/councillors-code-conduct-2021/",
    nolan: "unmarked",
    sector: "Scottish council",
  },
  {
    id: "ni-councillors",
    name: "Northern Ireland Code of Conduct for Councillors",
    short: "NI Councillors' Code",
    url: "https://www.communities-ni.gov.uk/publications/ni-local-government-code-conduct-councillors",
    nolan: "unmarked",
    sector: "NI council",
  },
  {
    id: "nics-ethics",
    name: "NICS Code of Ethics",
    short: "NICS Code of Ethics",
    url: "https://www.finance-ni.gov.uk/publications/nics-code-ethics",
    nolan: "all",
    sector: "NI central bodies",
  },
  {
    id: "nhs-wales-framework",
    name: "NHS Wales Values and Standards of Behaviour Framework",
    short: "NHS Wales Framework",
    url: "https://nwssp.nhs.wales/a-wp/governance-e-manual/living-public-service-values/values-and-standards-of-behaviour-framework/",
    nolan: "unmarked",
    sector: "Health and social care",
  },
];

interface Draft {
  name: string;
  codeId: string;
}

interface Plan {
  category: string;
  drafts: (rng: Rng) => Draft[];
  own?: number;
  none?: number;
  unchecked?: number;
}

const under = (codeId: string) => (name: string) => ({ name, codeId });

// About 4,000 bodies: Education ~68%, Council (England) ~26%, Welsh council ~2%, the rest small.
const PLANS: Plan[] = [
  {
    category: "Education",
    drafts: (rng) => {
      const kinds = ["Academy", "Academy", "Primary School", "Primary School", "Secondary School", "Nursery School", "Sixth Form College"];
      return Array.from({ length: 2720 }, (_, i) => {
        const kind = kinds[Math.floor(rng() * kinds.length)] as string;
        return { name: `Example ${kind} ${pad(i + 1)}`, codeId: "dfe-schools" };
      });
    },
    own: 3,
    none: 2,
    unchecked: 5,
  },
  {
    category: "Council (England)",
    drafts: (rng) => {
      const places = cross(MODIFIERS, PLACES, (m, p) => `${m}${p}`);
      const pool = cross(places, ["Parish Council", "Town Council", "District Council"], (p, t) => `${p} Example ${t}`);
      return takeNames(pool, 1040, rng).map(under("lga-model"));
    },
    own: 2,
    none: 1,
    unchecked: 2,
  },
  {
    category: "Welsh council",
    drafts: (rng) => {
      const pool = cross(WELSH_PLACES, ["", " Uchaf", " Isaf", " Fawr", " Fach", " Newydd", " Ganol", " Hen"], (p, s) => `${p}${s} Example Community Council`);
      return takeNames(pool, 80, rng).map(under("wales-order"));
    },
  },
  {
    category: "Health and social care",
    drafts: (rng) => [
      ...takeNames(cross(PLACES, ["NHS Trust", "Integrated Care Board"], (p, t) => `${p} Example ${t}`), 38, rng).map(under("nhs-business-conduct")),
      ...takeNames(WELSH_PLACES.map((p) => `${p} Example Health Board`), 7, rng).map(under("nhs-wales-framework")),
    ],
    own: 4,
    unchecked: 1,
  },
  {
    category: "Advisory/regulatory",
    drafts: (rng) => {
      const pool = takeNames(cross(["Example Advisory Committee on", "Example Regulatory Board for"], TOPICS, (a, t) => `${a} ${t}`), 35, rng);
      return pool.map((name, i) =>
        i < 26
          ? { name, codeId: "cabinet-office-board" }
          : i < 32
            ? { name, codeId: "civil-service-code" }
            : { name: `${name} (Northern Ireland)`, codeId: "nics-ethics" },
      );
    },
    own: 5,
    none: 1,
  },
  {
    category: "Police",
    drafts: (rng) => takeNames(cross(PLACES, ["Police", "Police and Crime Panel"], (p, t) => `${p} Example ${t}`), 20, rng).map(under("policing-ethics")),
  },
  {
    category: "Fire",
    drafts: (rng) => takeNames(PLACES.map((p) => `${p} Example Fire and Rescue Service`), 15, rng).map(under("nfcc-core")),
  },
  {
    category: "Scottish council",
    drafts: (rng) => takeNames(cross(SCOTTISH_PLACES, ["Council", "Community Council"], (p, t) => `${p} Example ${t}`), 12, rng).map(under("scotland-councillors")),
  },
  {
    category: "NI council",
    drafts: (rng) => takeNames(cross(NI_PLACES, ["District Council", "Borough Council"], (p, t) => `${p} Example ${t}`), 8, rng).map(under("ni-councillors")),
  },
  {
    category: "Justice",
    drafts: (rng) =>
      takeNames(TOPICS.map((t) => `Example Tribunal for ${t}`), 8, rng).map((name, i) => ({
        name,
        codeId: i < 5 ? "civil-service-code" : "cabinet-office-board",
      })),
    own: 2,
  },
  {
    category: "Media/culture/sport",
    drafts: (rng) => takeNames(TOPICS.map((t) => `Example Museum of ${t}`), 6, rng).map(under("cabinet-office-board")),
    own: 2,
  },
  {
    category: "Military",
    drafts: (rng) => takeNames(TOPICS.map((t) => `Example Defence Board for ${t}`), 4, rng).map(under("civil-service-code")),
    own: 1,
  },
  {
    category: "Science and research",
    drafts: (rng) => takeNames(TOPICS.map((t) => `Example Research Council for ${t}`), 4, rng).map(under("cabinet-office-board")),
    own: 1,
  },
  {
    category: "Transport",
    drafts: (rng) => takeNames(TOPICS.map((t) => `Example Transport Authority for ${t}`), 2, rng).map(under("civil-service-code")),
  },
  {
    category: "Environment",
    drafts: (rng) => takeNames(TOPICS.map((t) => `Example Environment Agency for ${t}`), 1, rng).map(under("civil-service-code")),
  },
];

export function buildSample(): Register {
  const rng = mulberry32(SEED);
  const bodies: Body[] = [];
  const ownCodes: Code[] = [];

  // About 20 own codes: mostly 'all', a few 'some', one 'none'; two without a link.
  const ownNolan = shuffle<Nolan>([...Array<Nolan>(14).fill("all"), ...Array<Nolan>(5).fill("some"), "none"], rng);
  const withoutUrl = new Set(shuffle(Array.from({ length: 20 }, (_, i) => i), rng).slice(0, 2));

  for (const plan of PLANS) {
    const drafts = plan.drafts(rng);
    const special: Status[] = [
      ...Array<Status>(plan.own ?? 0).fill("own"),
      ...Array<Status>(plan.none ?? 0).fill("none"),
      ...Array<Status>(plan.unchecked ?? 0).fill("unchecked"),
    ];
    const picked = shuffle(drafts.map((_, i) => i), rng).slice(0, special.length);
    const statusAt = new Map(picked.map((index, i) => [index, special[i] as Status]));

    drafts.forEach((draft, index) => {
      const id = `b${String(bodies.length + 1).padStart(5, "0")}`;
      const status = statusAt.get(index) ?? "shared";
      let codeId: string | null = draft.codeId;
      if (status === "own") {
        const n = ownCodes.length;
        codeId = `own-${id}`;
        ownCodes.push({
          id: codeId,
          name: `${draft.name} Code of Conduct`,
          short: `${draft.name} code`,
          kind: "own",
          url: withoutUrl.has(n) ? null : `https://example.org/codes/${codeId}`,
          nolan: ownNolan[n % ownNolan.length] ?? "all",
          sector: plan.category,
          bodies: 1,
        });
      } else if (status !== "shared") {
        codeId = null;
      }
      bodies.push({ id, name: draft.name, category: plan.category, status, codeId });
    });
  }

  const covered = new Map<string, number>();
  for (const body of bodies) {
    if (body.codeId) covered.set(body.codeId, (covered.get(body.codeId) ?? 0) + 1);
  }
  const sharedCodes: Code[] = SHARED.map((code) => ({ ...code, kind: "shared", bodies: covered.get(code.id) ?? 0 }));

  return {
    meta: {
      asOf: "sample",
      total: bodies.length,
      sample: true,
      note: "Generated sample data. Body names and own codes are fictional. The shared codes are real public documents, but their Nolan markings here are sample values for design review.",
    },
    codes: [...sharedCodes, ...ownCodes],
    bodies,
  };
}
