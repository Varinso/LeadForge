export type DemoLeadStatus = "new" | "interested" | "contacted" | "not_a_fit";

export type DemoLead = {
  id: string;
  name: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  category: string;
  score: number;
  status: DemoLeadStatus;
  emailSent: boolean;
  called: boolean;
  emailSubject: string;
  emailBody: string;
  callScript: string;
};

export type DemoCampaign = {
  id: string;
  name: string;
  niche: string;
  location: string;
  offer: string;
  createdAt: string;
  leads: DemoLead[];
};

export type DemoCalendarEvent = {
  id: string;
  title: string;
  startsAt: string;
  kind: "call" | "meeting" | "follow-up" | "custom";
};

export type DemoWorkspace = {
  campaigns: DemoCampaign[];
  events: DemoCalendarEvent[];
};

const DEMO_STORAGE_KEY = "leadforge-demo-workspace-v1";

function demoLead(
  id: string,
  name: string,
  email: string,
  phone: string,
  website: string,
  address: string,
  score: number,
  status: DemoLeadStatus,
  emailSent = false,
  called = false,
): DemoLead {
  return {
    id,
    name,
    email,
    phone,
    website,
    address,
    category: "Fencing contractor",
    score,
    status,
    emailSent,
    called,
    emailSubject: `A quick idea for ${name}`,
    emailBody: `Hi there,\n\nI was looking at ${name} and noticed an opportunity to help more local customers find your fencing services online.\n\nWould you be open to a short conversation about improving your local search visibility?\n\nBest,\nAlex`,
    callScript: `Hi, this is Alex. I was looking at ${name} and wanted to ask how you are currently bringing in new fencing projects from local search. Is now an okay time for a quick question?`,
  };
}

export function createDemoWorkspace(): DemoWorkspace {
  return {
    campaigns: [
      {
        id: "demo-campaign-fencing",
        name: "Texas fencing prospects",
        niche: "Fencing companies",
        location: "Austin, Texas",
        offer: "Local SEO",
        createdAt: "2026-11-26T14:00:00.000Z",
        leads: [
          demoLead(
            "demo-lead-lone-star",
            "Lone Star Fence Co.",
            "hello@lonestarfence.example",
            "(512) 555-0142",
            "lonestarfence.example",
            "Austin, TX",
            91,
            "interested",
            true,
            true,
          ),
          demoLead(
            "demo-lead-cedar-ridge",
            "Cedar Ridge Fencing",
            "contact@cedarridgefencing.example",
            "(512) 555-0173",
            "cedarridgefencing.example",
            "Round Rock, TX",
            78,
            "new",
          ),
          demoLead(
            "demo-lead-capital-gate",
            "Capital Gate & Rail",
            "",
            "(512) 555-0198",
            "",
            "Pflugerville, TX",
            63,
            "contacted",
            true,
          ),
          demoLead(
            "demo-lead-hill-country",
            "Hill Country Fence Works",
            "team@hillcountryfence.example",
            "",
            "hillcountryfence.example",
            "Georgetown, TX",
            54,
            "new",
          ),
        ],
      },
      {
        id: "demo-campaign-hvac",
        name: "HVAC website redesign",
        niche: "HVAC contractors",
        location: "San Antonio, Texas",
        offer: "Website redesign",
        createdAt: "2026-11-22T14:00:00.000Z",
        leads: [
          demoLead(
            "demo-lead-alamo-air",
            "Alamo Air & Heat",
            "office@alamoair.example",
            "(210) 555-0136",
            "alamoair.example",
            "San Antonio, TX",
            86,
            "new",
          ),
          demoLead(
            "demo-lead-mission-comfort",
            "Mission Comfort Systems",
            "info@missioncomfort.example",
            "(210) 555-0122",
            "missioncomfort.example",
            "San Antonio, TX",
            69,
            "interested",
            false,
            true,
          ),
        ],
      },
    ],
    events: [
      {
        id: "demo-event-discovery",
        title: "Discovery call · Lone Star Fence Co.",
        startsAt: "2026-11-30T16:00:00.000Z",
        kind: "meeting",
      },
      {
        id: "demo-event-follow-up",
        title: "Follow up · Cedar Ridge Fencing",
        startsAt: "2026-12-02T15:30:00.000Z",
        kind: "follow-up",
      },
      {
        id: "demo-event-review",
        title: "Review HVAC prospects",
        startsAt: "2026-12-04T17:00:00.000Z",
        kind: "custom",
      },
    ],
  };
}

export function loadDemoWorkspace(): DemoWorkspace | null {
  try {
    const stored = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "campaigns" in parsed &&
      Array.isArray(parsed.campaigns) &&
      "events" in parsed &&
      Array.isArray(parsed.events)
    ) {
      return parsed as DemoWorkspace;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveDemoWorkspace(workspace: DemoWorkspace): void {
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(workspace));
  } catch {
    // The sample workspace remains usable for this visit if browser storage is unavailable.
  }
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(cell.trim());
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  row.push(cell.trim());
  if (row.some((value) => value.length > 0)) rows.push(row);
  return rows;
}

export function csvCell(value: string | number | boolean): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function makeCsv(headers: string[], rows: Array<Array<string | number | boolean>>): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}