import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  FileUp,
  Globe,
  LayoutDashboard,
  Mail,
  MapPin,
  PhoneCall,
  Plus,
  RotateCcw,
  Search,
  Send,
  Settings,
  Sparkles,
  Target,
  Upload,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  createDemoWorkspace,
  loadDemoWorkspace,
  makeCsv,
  parseCsv,
  saveDemoWorkspace,
  type DemoCampaign,
  type DemoLead,
  type DemoLeadStatus,
  type DemoWorkspace,
} from "@/lib/demo-data";
import { toast } from "sonner";

type View = "overview" | "campaigns" | "leads" | "new" | "upload" | "calendar" | "settings";

const NAV_ITEMS: Array<{ id: View; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "campaigns", label: "Campaigns", icon: Users },
  { id: "leads", label: "Leads", icon: Users },
  { id: "new", label: "New campaign", icon: Plus },
  { id: "upload", label: "Upload & Email", icon: Upload },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "settings", label: "Settings", icon: Settings },
];

const VIEW_INFO: Record<View, { title: string; description: string }> = {
  overview: { title: "Overview", description: "Your prospect pipeline at a glance." },
  campaigns: { title: "Campaigns", description: "Review prospects and manage your local examples." },
  leads: { title: "Leads", description: "Browse and filter all prospects across your campaigns." },
  new: { title: "New campaign", description: "Define who you want to reach." },
  upload: { title: "Upload & Email", description: "Import a list or create a blank CSV header." },
  calendar: { title: "Calendar", description: "Plan follow-ups and meetings in this browser." },
  settings: { title: "Settings", description: "Live integrations stay private in your signed-in workspace." },
};

const STATUS_OPTIONS: Array<{ value: DemoLeadStatus; label: string }> = [
  { value: "new", label: "New" },
  { value: "interested", label: "Interested" },
  { value: "contacted", label: "Contacted" },
  { value: "not_a_fit", label: "Not a fit" },
];

function makeId(prefix: string): string {
  return `${prefix}-${window.crypto.randomUUID()}`;
}

function displayDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(new Date(value));
}

function statusStyle(status: DemoLeadStatus): string {
  if (status === "interested") return "border-primary/40 bg-primary/10 text-primary";
  if (status === "contacted") return "border-accent bg-accent text-accent-foreground";
  if (status === "not_a_fit") return "border-border bg-muted text-muted-foreground";
  return "border-border bg-background text-foreground";
}

function downloadFile(filename: string, content: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function campaignCsv(campaign: DemoCampaign): string {
  return makeCsv(
    [
      "Company Name",
      "Phone Number",
      "Email Address",
      "Website",
      "Office Address",
      "Lead Score",
      "Status",
      "Email Sent",
      "Called",
    ],
    campaign.leads.map((lead) => [
      lead.name,
      lead.phone,
      lead.email,
      lead.website,
      lead.address,
      lead.score,
      lead.status,
      lead.emailSent ? "Yes" : "No",
      lead.called ? "Yes" : "No",
    ]),
  );
}

function extractColumnNames(emailText: string): string[] {
  const match = /(?:column names|columns?)\s*(?:are|:)?\s*/i.exec(emailText);
  const raw = match ? emailText.slice(match.index + match[0].length) : emailText;
  const names = raw
    .split(/[\r\n,;]+/)
    .map((name) => name.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .map((name) => name.replace(/[.!?]+$/, "").trim())
    .filter((name) => name.length > 0);
  const seen = new Set<string>();
  return names.filter((name) => {
    const key = name.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function leadFromCsvRow(headers: string[], values: string[], index: number): DemoLead | null {
  const normalized = headers.map((header) => header.trim().toLowerCase());
  const get = (matches: string[]) => {
    const column = normalized.findIndex((header) => matches.some((match) => header.includes(match)));
    return column >= 0 ? (values[column] ?? "").trim() : "";
  };
  const name = get(["business name", "company name", "business", "company", "first name", "name"]);
  if (!name) return null;
  const email = get(["email"]);
  const phone = get(["phone", "telephone", "contact number", "contact"]);
  const website = get(["website", "web site", "url", "site"]);
  const address = get(["office address", "address", "city", "location"]);
  const category = get(["category", "industry", "niche"]);
  return {
    id: `imported-${Date.now()}-${index}`,
    name,
    email,
    phone,
    website,
    address,
    category: category || "Imported prospect",
    score: 50,
    status: "new",
    emailSent: false,
    called: false,
    emailSubject: `A quick idea for ${name}`,
    emailBody: `Hi there,\n\nI was looking at ${name} and wanted to share an idea that could help bring in more local customers.\n\nWould a short conversation be useful?\n\nBest,\nAlex`,
    callScript: `Hi, this is Alex. I was looking at ${name} and wanted to learn a little about your goals for bringing in new customers. Is now an okay time for a quick question?`,
  };
}

function StatTile({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Users;
  label: string;
  value: string | number;
  detail: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-semibold text-foreground">{value}</p>
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}

export function DemoWorkspace() {
  const [workspace, setWorkspace] = useState<DemoWorkspace>(() => createDemoWorkspace());
  const [storageReady, setStorageReady] = useState(false);
  const [view, setView] = useState<View>("overview");
  const [selectedCampaignId, setSelectedCampaignId] = useState("demo-campaign-fencing");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [websiteFilter, setWebsiteFilter] = useState("all");
  const [emailFilter, setEmailFilter] = useState("all");
  const [leadSearch, setLeadSearch] = useState("");
  const [leadStatusFilter, setLeadStatusFilter] = useState("all");
  const [leadCampaignFilter, setLeadCampaignFilter] = useState("all");
  const [offer, setOffer] = useState("Local SEO");
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [columnEmail, setColumnEmail] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [importedCount, setImportedCount] = useState<number | null>(null);

  useEffect(() => {
    const stored = loadDemoWorkspace();
    if (stored) setWorkspace(stored);
    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (storageReady) saveDemoWorkspace(workspace);
  }, [storageReady, workspace]);

  const activeCampaign =
    workspace.campaigns.find((campaign) => campaign.id === selectedCampaignId) ??
    workspace.campaigns[0] ??
    null;
  const allLeads = useMemo(() => workspace.campaigns.flatMap((campaign) => campaign.leads), [workspace]);
  const selectedLead = allLeads.find((lead) => lead.id === selectedLeadId) ?? null;
  const pageInfo = VIEW_INFO[view];
  const hotCount = allLeads.filter((lead) => lead.score >= 80).length;
  const draftedCount = allLeads.filter((lead) => Boolean(lead.emailSubject && lead.emailBody)).length;
  const contactedCount = allLeads.filter((lead) => lead.status === "contacted").length;
  const statusCounts = STATUS_OPTIONS.map(({ value, label }) => ({
    value,
    label,
    count: allLeads.filter((lead) => lead.status === value).length,
  }));
  const visibleLeads = (activeCampaign?.leads ?? []).filter((lead) => {
    const query = search.trim().toLowerCase();
    const matchesText =
      !query ||
      [lead.name, lead.email, lead.phone, lead.address, lead.website].some((value) =>
        value.toLowerCase().includes(query),
      );
    const matchesWebsite =
      websiteFilter === "all" || (websiteFilter === "has" ? Boolean(lead.website) : !lead.website);
    const matchesEmail = emailFilter === "all" || (emailFilter === "has" ? Boolean(lead.email) : !lead.email);
    return matchesText && matchesWebsite && matchesEmail;
  });

  function updateLead(leadId: string, changes: Partial<DemoLead>) {
    setWorkspace((previous) => ({
      ...previous,
      campaigns: previous.campaigns.map((campaign) => ({
        ...campaign,
        leads: campaign.leads.map((lead) => (lead.id === leadId ? { ...lead, ...changes } : lead)),
      })),
    }));
  }

  function createCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("campaignName") ?? "").trim();
    const niche = String(formData.get("niche") ?? "").trim();
    const location = String(formData.get("location") ?? "").trim();
    if (!name || !niche || !location) return;
    const campaign: DemoCampaign = {
      id: makeId("campaign"),
      name,
      niche,
      location,
      offer,
      createdAt: new Date().toISOString(),
      leads: [],
    };
    setWorkspace((previous) => ({ ...previous, campaigns: [campaign, ...previous.campaigns] }));
    setSelectedCampaignId(campaign.id);
    setView("campaigns");
    toast.success("Campaign saved in this browser. Live collection is off in demo mode.");
  }

  async function importCsv(file: File | undefined) {
    if (!file) return;
    try {
      const rows = parseCsv(await file.text());
      const headers = rows[0] ?? [];
      const leads = rows
        .slice(1)
        .map((row, index) => leadFromCsvRow(headers, row, index))
        .filter((lead): lead is DemoLead => lead !== null);
      if (leads.length === 0) {
        toast.error("No company names were found. Include a Business Name or Company Name column.");
        return;
      }
      const campaign: DemoCampaign = {
        id: makeId("campaign-import"),
        name: file.name.replace(/\.csv$/i, "") || "Imported prospects",
        niche: "CSV import",
        location: "Uploaded list",
        offer: "Imported list",
        createdAt: new Date().toISOString(),
        leads,
      };
      setWorkspace((previous) => ({ ...previous, campaigns: [campaign, ...previous.campaigns] }));
      setSelectedCampaignId(campaign.id);
      setImportedCount(leads.length);
      toast.success(`${leads.length} prospects imported into this browser.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to read this CSV file.");
    }
  }

  function addCalendarEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!eventTitle.trim() || !eventDate) return;
    const newEvent = {
      id: makeId("event"),
      title: eventTitle.trim(),
      startsAt: new Date(eventDate).toISOString(),
      kind: "custom" as const,
    };
    setWorkspace((previous) => ({ ...previous, events: [...previous.events, newEvent] }));
    setEventTitle("");
    setEventDate("");
    toast.success("Event saved in this browser.");
  }

  function resetDemo() {
    const freshWorkspace = createDemoWorkspace();
    setWorkspace(freshWorkspace);
    setSelectedCampaignId("demo-campaign-fencing");
    setSelectedLeadId(null);
    setView("overview");
    setSearch("");
    setImportedCount(null);
    toast.success("Demo workspace restored to its sample data.");
  }

  function renderNavItem(item: (typeof NAV_ITEMS)[number], mobile = false) {
    const Icon = item.icon;
    const active = view === item.id;
    return (
      <Button
        key={item.id}
        type="button"
        variant={active ? "secondary" : "ghost"}
        size={mobile ? "sm" : "default"}
        className={`justify-start gap-2 ${mobile ? "shrink-0" : "w-full"}`}
        onClick={() => setView(item.id)}
      >
        <Icon className="size-4" aria-hidden="true" />
        {item.label}
      </Button>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-5">
          <span className="grid size-9 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <Target className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold text-sidebar-foreground">LeadForge</p>
            <p className="text-xs text-muted-foreground">Prospecting workspace</p>
          </div>
        </div>
        <div className="px-4 pt-5">
          <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary">
            DEMO WORKSPACE
          </Badge>
        </div>
        <nav aria-label="Demo navigation" className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => renderNavItem(item))}
        </nav>
        <div className="border-t border-sidebar-border p-3">
          <Button asChild variant="outline" className="w-full justify-start gap-2">
            <Link to="/auth" search={{ next: undefined }}>
              <ArrowRight className="size-4" aria-hidden="true" />
              Open live workspace
            </Link>
          </Button>
        </div>
      </aside>

      <div className="min-w-0 lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground lg:hidden">
                <Target className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">LeadForge</p>
                <p className="hidden text-xs text-muted-foreground sm:block">Browser-only demo</p>
              </div>
              <Badge variant="outline" className="shrink-0 border-primary/40 bg-primary/10 text-primary">
                DEMO
              </Badge>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                title="Reset demo data"
                aria-label="Reset demo data"
                onClick={resetDemo}
              >
                <RotateCcw className="size-4" aria-hidden="true" />
              </Button>
              <Button asChild variant="outline" size="sm" className="gap-2">
                <Link to="/auth" search={{ next: undefined }}>
                  <ArrowRight className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Live workspace</span>
                  <span className="sm:hidden">Sign in</span>
                </Link>
              </Button>
            </div>
          </div>
          <nav aria-label="Demo navigation" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:hidden">
            {NAV_ITEMS.map((item) => renderNavItem(item, true))}
          </nav>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="mb-2 flex items-center gap-2 text-xs font-medium uppercase text-muted-foreground">
                <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                Sample workspace
              </p>
              <h1 className="text-2xl font-semibold">{pageInfo.title}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{pageInfo.description}</p>
            </div>
            {view !== "new" && view !== "settings" && (
              <Button type="button" className="gap-2" onClick={() => setView("new")}>
                <Plus className="size-4" aria-hidden="true" />
                New campaign
              </Button>
            )}
          </div>

          <div className="mb-6 flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-muted-foreground">
              Demo changes stay in this browser. Sign in to collect live leads and use your connected tools.
            </p>
          </div>

          {view === "overview" && (
            <OverviewView
              workspace={workspace}
              leads={allLeads}
              hotCount={hotCount}
              draftedCount={draftedCount}
              contactedCount={contactedCount}
              statusCounts={statusCounts}
              onOpenCampaign={(campaignId) => {
                setSelectedCampaignId(campaignId);
                setView("campaigns");
              }}
              onOpenLead={(leadId) => setSelectedLeadId(leadId)}
            />
          )}

          {view === "campaigns" && (
            <CampaignsView
              campaigns={workspace.campaigns}
              activeCampaign={activeCampaign}
              selectedCampaignId={activeCampaign?.id ?? ""}
              leads={visibleLeads}
              search={search}
              websiteFilter={websiteFilter}
              emailFilter={emailFilter}
              onChooseCampaign={setSelectedCampaignId}
              onSearch={setSearch}
              onWebsiteFilter={setWebsiteFilter}
              onEmailFilter={setEmailFilter}
              onOpenLead={(leadId) => setSelectedLeadId(leadId)}
            />
          )}

          {view === "leads" && (
            <DemoLeadsView
              campaigns={workspace.campaigns}
              search={leadSearch}
              statusFilter={leadStatusFilter}
              campaignFilter={leadCampaignFilter}
              onSearch={setLeadSearch}
              onStatusFilter={setLeadStatusFilter}
              onCampaignFilter={setLeadCampaignFilter}
              onOpenLead={(leadId) => setSelectedLeadId(leadId)}
            />
          )}

          {view === "new" && <NewCampaignView offer={offer} onOfferChange={setOffer} onSubmit={createCampaign} />}

          {view === "upload" && (
            <UploadView
              headers={csvHeaders}
              emailText={columnEmail}
              importedCount={importedCount}
              onEmailText={setColumnEmail}
              onExtract={() => {
                const names = extractColumnNames(columnEmail);
                setCsvHeaders(names);
                if (names.length === 0) toast.error("Add the requested column names to extract them.");
              }}
              onDownloadHeaders={() => {
                if (csvHeaders.length === 0) return;
                downloadFile("csv-headers.csv", makeCsv(csvHeaders, []));
              }}
              onImport={importCsv}
            />
          )}

          {view === "calendar" && (
            <CalendarView
              events={workspace.events}
              eventTitle={eventTitle}
              eventDate={eventDate}
              onTitleChange={setEventTitle}
              onDateChange={setEventDate}
              onSubmit={addCalendarEvent}
              onDelete={(eventId) =>
                setWorkspace((previous) => ({
                  ...previous,
                  events: previous.events.filter((calendarEvent) => calendarEvent.id !== eventId),
                }))
              }
            />
          )}

          {view === "settings" && <SettingsView />}
        </main>
      </div>

      <Sheet open={Boolean(selectedLead)} onOpenChange={(open) => !open && setSelectedLeadId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          {selectedLead && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedLead.name}</SheetTitle>
                <SheetDescription>{selectedLead.category || "Prospect"}</SheetDescription>
              </SheetHeader>
              <div className="mt-6 space-y-6 px-4 pb-8">
                <div className="grid gap-3 sm:grid-cols-2">
                  <ContactFact icon={Mail} value={selectedLead.email || "No email found"} />
                  <ContactFact icon={PhoneCall} value={selectedLead.phone || "No phone number"} />
                  <ContactFact icon={Globe} value={selectedLead.website || "No website"} />
                  <ContactFact icon={MapPin} value={selectedLead.address || "No address"} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Lead score</p>
                    <p className="mt-1 text-2xl font-semibold">{selectedLead.score}<span className="text-sm font-normal text-muted-foreground"> / 100</span></p>
                  </div>
                  <Badge variant="outline" className={statusStyle(selectedLead.status)}>
                    {STATUS_OPTIONS.find((option) => option.value === selectedLead.status)?.label}
                  </Badge>
                  <Select
                    value={selectedLead.status}
                    onValueChange={(value) => updateLead(selectedLead.id, { status: value as DemoLeadStatus })}
                  >
                    <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold">Personalized email draft</h2>
                      <p className="text-xs text-muted-foreground">Edit and save locally; sending is unavailable in demo mode.</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => {
                        const nextBody = `Hi there,\n\nI was looking at ${selectedLead.name} and thought there may be an opportunity to reach more local customers.\n\nWould you be open to a short conversation?\n\nBest,\nAlex`;
                        updateLead(selectedLead.id, {
                          emailSubject: `A quick idea for ${selectedLead.name}`,
                          emailBody: nextBody,
                        });
                      }}
                    >
                      <Sparkles className="size-4" aria-hidden="true" />
                      Refresh sample
                    </Button>
                  </div>
                  <Input
                    aria-label="Email subject"
                    value={selectedLead.emailSubject}
                    onChange={(event) => updateLead(selectedLead.id, { emailSubject: event.target.value })}
                  />
                  <Textarea
                    aria-label="Email draft"
                    rows={8}
                    value={selectedLead.emailBody}
                    onChange={(event) => updateLead(selectedLead.id, { emailBody: event.target.value })}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(`${selectedLead.emailSubject}\n\n${selectedLead.emailBody}`);
                          toast.success("Draft copied.");
                        } catch {
                          toast.error("Clipboard access is unavailable in this browser.");
                        }
                      }}
                    >
                      <Check className="size-4" aria-hidden="true" /> Copy draft
                    </Button>
                    <Button type="button" disabled title="Email sending is off in the demo workspace" className="gap-2">
                      <Send className="size-4" aria-hidden="true" /> Send email
                    </Button>
                  </div>
                </section>
                <section className="space-y-3">
                  <div>
                    <h2 className="text-sm font-semibold">Call script</h2>
                    <p className="text-xs text-muted-foreground">Sample text only; no calls or recordings are created.</p>
                  </div>
                  <Textarea
                    aria-label="Call script"
                    rows={6}
                    value={selectedLead.callScript}
                    onChange={(event) => updateLead(selectedLead.id, { callScript: event.target.value })}
                  />
                  <Button type="button" variant="outline" disabled title="Calling and call logging are off in the demo workspace" className="gap-2">
                    <PhoneCall className="size-4" aria-hidden="true" /> Call via GHL
                  </Button>
                </section>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function OverviewView({
  workspace,
  leads,
  hotCount,
  draftedCount,
  contactedCount,
  statusCounts,
  onOpenCampaign,
  onOpenLead,
}: {
  workspace: DemoWorkspace;
  leads: DemoLead[];
  hotCount: number;
  draftedCount: number;
  contactedCount: number;
  statusCounts: Array<{ value: DemoLeadStatus; label: string; count: number }>;
  onOpenCampaign: (campaignId: string) => void;
  onOpenLead: (leadId: string) => void;
}) {
  const topLeads = [...leads].sort((a, b) => b.score - a.score).slice(0, 5);
  const maxStatusCount = Math.max(1, ...statusCounts.map((status) => status.count));

  return (
    <div className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Users} label="Total prospects" value={leads.length} detail="Across your sample campaigns" />
        <StatTile icon={Target} label="High-fit leads" value={hotCount} detail="Lead score of 80 or higher" />
        <StatTile icon={Mail} label="Drafts ready" value={draftedCount} detail="Personalized sample drafts" />
        <StatTile icon={Activity} label="Contacted" value={contactedCount} detail="Local status tracking only" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]">
        <div className="rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
            <div>
              <h2 className="font-semibold">Suggested prospects</h2>
              <p className="mt-1 text-sm text-muted-foreground">Highest-scoring sample leads</p>
            </div>
            <Badge variant="outline">{topLeads.length} shown</Badge>
          </div>
          {topLeads.length > 0 ? (
            <div className="divide-y divide-border">
              {topLeads.map((lead) => (
                <button
                  key={lead.id}
                  type="button"
                  className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-muted/50 sm:px-5"
                  onClick={() => onOpenLead(lead.id)}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{lead.name}</span>
                    <span className="mt-1 block truncate text-xs text-muted-foreground">{lead.address || lead.category}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary">{lead.score}</Badge>
                    <ArrowRight className="size-4 text-muted-foreground" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">Import a list or create a campaign to begin.</p>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
            <h2 className="font-semibold">Pipeline status</h2>
            <div className="mt-5 space-y-4">
              {statusCounts.map((status) => (
                <div key={status.value}>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{status.label}</span>
                    <span className="font-medium">{status.count}</span>
                  </div>
                  <Progress value={(status.count / maxStatusCount) * 100} aria-label={`${status.label}: ${status.count}`} />
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-semibold">Recent campaigns</h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => onOpenCampaign(workspace.campaigns[0]?.id ?? "")}>
                View all
              </Button>
            </div>
            <div className="space-y-1">
              {workspace.campaigns.slice(0, 4).map((campaign) => (
                <button
                  key={campaign.id}
                  type="button"
                  className="flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left hover:bg-muted/50"
                  onClick={() => onOpenCampaign(campaign.id)}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{campaign.name}</span>
                    <span className="mt-1 block truncate text-xs text-muted-foreground">{campaign.niche} · {campaign.location}</span>
                  </span>
                  <Badge variant="secondary" className="shrink-0">{campaign.leads.length}</Badge>
                </button>
              ))}
              {workspace.campaigns.length === 0 && <p className="px-2 py-5 text-sm text-muted-foreground">No campaigns yet.</p>}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function CampaignsView({
  campaigns,
  activeCampaign,
  selectedCampaignId,
  leads,
  search,
  websiteFilter,
  emailFilter,
  onChooseCampaign,
  onSearch,
  onWebsiteFilter,
  onEmailFilter,
  onOpenLead,
}: {
  campaigns: DemoCampaign[];
  activeCampaign: DemoCampaign | null;
  selectedCampaignId: string;
  leads: DemoLead[];
  search: string;
  websiteFilter: string;
  emailFilter: string;
  onChooseCampaign: (campaignId: string) => void;
  onSearch: (value: string) => void;
  onWebsiteFilter: (value: string) => void;
  onEmailFilter: (value: string) => void;
  onOpenLead: (leadId: string) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose campaign">
        {campaigns.map((campaign) => (
          <Button
            key={campaign.id}
            type="button"
            variant={campaign.id === selectedCampaignId ? "secondary" : "outline"}
            onClick={() => onChooseCampaign(campaign.id)}
            className="h-auto min-h-10 justify-start py-2 text-left"
          >
            <span className="min-w-0">
              <span className="block truncate">{campaign.name}</span>
              <span className="block text-xs font-normal text-muted-foreground">{campaign.leads.length} prospects</span>
            </span>
          </Button>
        ))}
      </div>

      {activeCampaign ? (
        <section className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex flex-col gap-4 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold">{activeCampaign.name}</h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span>{activeCampaign.niche}</span><span className="hidden sm:inline">·</span><span>{activeCampaign.location}</span>
                {activeCampaign.offer && <Badge variant="outline" className="ml-1">{activeCampaign.offer}</Badge>}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              className="shrink-0 gap-2"
              onClick={() => downloadFile(`${activeCampaign.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "campaign"}.csv`, campaignCsv(activeCampaign))}
            >
              <ArrowDownToLine className="size-4" aria-hidden="true" /> Export CSV
            </Button>
          </div>
          <div className="grid gap-3 border-b border-border p-4 md:grid-cols-[minmax(200px,1fr)_170px_170px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search prospects" className="pl-9" />
            </div>
            <Select value={websiteFilter} onValueChange={onWebsiteFilter}>
              <SelectTrigger aria-label="Filter by website"><SelectValue placeholder="Website" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All websites</SelectItem>
                <SelectItem value="has">Has website</SelectItem>
                <SelectItem value="missing">No website</SelectItem>
              </SelectContent>
            </Select>
            <Select value={emailFilter} onValueChange={onEmailFilter}>
              <SelectTrigger aria-label="Filter by email"><SelectValue placeholder="Email" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All emails</SelectItem>
                <SelectItem value="has">Has email</SelectItem>
                <SelectItem value="missing">No email</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Business</th>
                  <th scope="col" className="px-4 py-3 font-medium">Email & phone</th>
                  <th scope="col" className="px-4 py-3 font-medium">Website</th>
                  <th scope="col" className="px-4 py-3 font-medium">Score</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {leads.map((lead) => (
                  <tr key={lead.id} className="transition-colors hover:bg-muted/30">
                    <td className="max-w-[240px] px-4 py-3">
                      <button type="button" className="block max-w-full truncate text-left font-medium hover:text-primary" onClick={() => onOpenLead(lead.id)}>
                        {lead.name}
                      </button>
                      <span className="mt-1 block truncate text-xs text-muted-foreground">{lead.address || lead.category}</span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="block max-w-[220px] truncate">{lead.email || "No email"}</span>
                      <span className="mt-1 block text-muted-foreground">{lead.phone || "No phone"}</span>
                    </td>
                    <td className="max-w-[190px] px-4 py-3">
                      {lead.website ? (
                        <span className="flex items-center gap-1 truncate text-xs text-muted-foreground"><Globe className="size-3 shrink-0" aria-hidden="true" />{lead.website}</span>
                      ) : <span className="text-xs text-muted-foreground">Missing</span>}
                    </td>
                    <td className="px-4 py-3"><Badge variant="outline" className={lead.score >= 80 ? "border-primary/40 bg-primary/10 text-primary" : ""}>{lead.score}</Badge></td>
                    <td className="px-4 py-3"><Badge variant="outline" className={statusStyle(lead.status)}>{STATUS_OPTIONS.find((status) => status.value === lead.status)?.label}</Badge></td>
                  </tr>
                ))}
                {leads.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-14 text-center text-muted-foreground">No prospects match these filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">Showing {leads.length} of {activeCampaign.leads.length} prospects · Changes are stored in this browser</div>
        </section>
      ) : (
        <div className="rounded-lg border border-dashed border-border bg-card px-6 py-16 text-center">
          <Users className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 font-medium">No campaigns yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Create a local campaign or import a CSV.</p>
        </div>
      )}
    </div>
  );
}

function DemoLeadsView({
  campaigns,
  search,
  statusFilter,
  campaignFilter,
  onSearch,
  onStatusFilter,
  onCampaignFilter,
  onOpenLead,
}: {
  campaigns: DemoCampaign[];
  search: string;
  statusFilter: string;
  campaignFilter: string;
  onSearch: (value: string) => void;
  onStatusFilter: (value: string) => void;
  onCampaignFilter: (value: string) => void;
  onOpenLead: (leadId: string) => void;
}) {
  const leads = campaigns.flatMap((campaign) =>
    campaign.leads.map((lead) => ({
      ...lead,
      campaignId: campaign.id,
      campaignName: campaign.name,
    })),
  );
  const query = search.trim().toLowerCase();
  const visibleLeads = leads.filter((lead) => {
    const matchesText =
      !query ||
      [lead.name, lead.email, lead.phone, lead.website, lead.address, lead.category, lead.campaignName]
        .some((value) => value.toLowerCase().includes(query));
    const matchesStatus = statusFilter === "all" || lead.status === statusFilter;
    const matchesCampaign = campaignFilter === "all" || lead.campaignId === campaignFilter;
    return matchesText && matchesStatus && matchesCampaign;
  });
  const highFitCount = leads.filter((lead) => lead.score >= 80).length;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile icon={Users} label="All leads" value={leads.length} detail="Across all campaigns" />
        <StatTile icon={Target} label="High-fit leads" value={highFitCount} detail="Lead score of 80 or higher" />
        <StatTile icon={Search} label="Currently shown" value={visibleLeads.length} detail="Matches your filters" />
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_240px]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="Search businesses, contacts, websites"
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={onStatusFilter}>
          <SelectTrigger aria-label="Filter leads by status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUS_OPTIONS.map((status) => (
              <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={campaignFilter} onValueChange={onCampaignFilter}>
          <SelectTrigger aria-label="Filter leads by campaign"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All campaigns</SelectItem>
            {campaigns.map((campaign) => (
              <SelectItem key={campaign.id} value={campaign.id}>{campaign.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <section className="overflow-hidden rounded-lg border border-border bg-card" aria-label="All leads">
        {visibleLeads.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <h2 className="font-semibold">{leads.length > 0 ? "No matching leads" : "No leads collected yet"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {leads.length > 0 ? "Try changing the status, campaign, or search." : "Import a list or create a campaign to add leads."}
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-border lg:hidden">
              {visibleLeads.map((lead) => (
                <article key={lead.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Button type="button" variant="link" className="h-auto justify-start p-0 text-left font-semibold" onClick={() => onOpenLead(lead.id)}>
                        {lead.name}<ArrowRight className="ml-1 size-3.5" aria-hidden="true" />
                      </Button>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{lead.campaignName}</p>
                    </div>
                    <Badge variant="outline" className={lead.score >= 80 ? "border-primary/40 bg-primary/10 text-primary" : ""}>{lead.score}</Badge>
                  </div>
                  <div className="space-y-1 text-xs text-muted-foreground">
                    {lead.email && <p className="flex min-w-0 items-center gap-2"><Mail className="size-3.5 shrink-0" aria-hidden="true" /><span className="truncate">{lead.email}</span></p>}
                    {lead.phone && <p className="flex items-center gap-2"><PhoneCall className="size-3.5 shrink-0" aria-hidden="true" />{lead.phone}</p>}
                    {lead.website && <p className="flex min-w-0 items-center gap-2"><Globe className="size-3.5 shrink-0" aria-hidden="true" /><span className="truncate">{lead.website}</span></p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className={statusStyle(lead.status)}>{STATUS_OPTIONS.find((status) => status.value === lead.status)?.label}</Badge>
                    <Badge variant="secondary">Email {lead.emailSent ? "sent" : "not sent"}</Badge>
                    <Badge variant="secondary">Call {lead.called ? "logged" : "not logged"}</Badge>
                  </div>
                  {lead.emailBody && <p className="line-clamp-2 text-xs text-muted-foreground">{lead.emailBody}</p>}
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[1120px] text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Business</th>
                    <th scope="col" className="px-4 py-3 font-medium">Campaign</th>
                    <th scope="col" className="px-4 py-3 font-medium">Contact</th>
                    <th scope="col" className="px-4 py-3 font-medium">Lead score</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                    <th scope="col" className="px-4 py-3 font-medium">Email sent</th>
                    <th scope="col" className="px-4 py-3 font-medium">Called</th>
                    <th scope="col" className="px-4 py-3 font-medium">Outreach draft</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visibleLeads.map((lead) => (
                    <tr key={lead.id} className="align-top hover:bg-muted/30">
                      <td className="max-w-64 px-4 py-3">
                        <Button type="button" variant="link" className="h-auto justify-start p-0 text-left font-medium" onClick={() => onOpenLead(lead.id)}>{lead.name}<ArrowRight className="ml-1 size-3.5" aria-hidden="true" /></Button>
                        <p className="mt-1 truncate text-xs text-muted-foreground">{lead.website || lead.address || "—"}</p>
                      </td>
                      <td className="max-w-48 px-4 py-3">{lead.campaignName}</td>
                      <td className="max-w-56 space-y-1 px-4 py-3 text-xs">
                        {lead.email && <p className="truncate">{lead.email}</p>}
                        {lead.phone && <p className="text-muted-foreground">{lead.phone}</p>}
                        {!lead.email && !lead.phone && <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="px-4 py-3"><Badge variant="outline" className={lead.score >= 80 ? "border-primary/40 bg-primary/10 text-primary" : ""}>{lead.score}</Badge></td>
                      <td className="px-4 py-3"><Badge variant="outline" className={statusStyle(lead.status)}>{STATUS_OPTIONS.find((status) => status.value === lead.status)?.label}</Badge></td>
                      <td className="px-4 py-3 text-muted-foreground">{lead.emailSent ? "Yes" : "No"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{lead.called ? "Yes" : "No"}</td>
                      <td className="max-w-72 px-4 py-3"><p className="line-clamp-2 text-xs text-muted-foreground">{lead.emailBody || lead.callScript || "—"}</p></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
          Showing {visibleLeads.length} of {leads.length} leads · Changes are stored in this browser
        </div>
      </section>
    </div>
  );
}

function NewCampaignView({ offer, onOfferChange, onSubmit }: { offer: string; onOfferChange: (value: string) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-6 rounded-lg border border-border bg-card p-4 sm:p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="demo-campaign-name">Campaign name</Label>
          <Input id="demo-campaign-name" name="campaignName" required placeholder="e.g. Austin fencing prospects" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="demo-niche">Business type</Label>
          <Input id="demo-niche" name="niche" required placeholder="e.g. fencing companies" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="demo-location">Location</Label>
          <Input id="demo-location" name="location" required placeholder="e.g. Austin, Texas" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="demo-offer">What are you offering?</Label>
          <Select value={offer} onValueChange={onOfferChange}>
            <SelectTrigger id="demo-offer"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[
                "SEO",
                "Website redesign",
                "Google Ads",
                "Social media",
                "Reviews",
                "Local SEO",
              ].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="demo-ideal-customer">Ideal customer notes</Label>
          <Textarea id="demo-ideal-customer" name="idealCustomer" rows={4} placeholder="For example: established companies with a good rating and a dated website." />
        </div>
      </div>
      <div className="flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-lg text-sm text-muted-foreground">Choose live collection to find real businesses, or save a browser-only demo campaign.</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="outline" className="gap-2">
            <Link to="/auth" search={{ next: "/campaigns/new" }}>
              <Search className="size-4" aria-hidden="true" />Collect live leads
            </Link>
          </Button>
          <Button type="submit" className="gap-2"><Plus className="size-4" aria-hidden="true" />Create demo campaign</Button>
        </div>
      </div>
    </form>
  );
}

function UploadView({
  headers,
  emailText,
  importedCount,
  onEmailText,
  onExtract,
  onDownloadHeaders,
  onImport,
}: {
  headers: string[];
  emailText: string;
  importedCount: number | null;
  onEmailText: (value: string) => void;
  onExtract: () => void;
  onDownloadHeaders: () => void;
  onImport: (file: File | undefined) => void;
}) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground"><FileUp className="size-5" aria-hidden="true" /></span>
          <div>
            <h2 className="font-semibold">Import a prospect list</h2>
            <p className="mt-1 text-sm text-muted-foreground">Upload a CSV with a business name and any contact columns you have.</p>
          </div>
        </div>
        <div className="mt-6 space-y-4">
          <Label htmlFor="demo-csv-file">CSV file</Label>
          <Input id="demo-csv-file" type="file" accept=".csv,text/csv" onChange={(event) => onImport(event.currentTarget.files?.[0])} />
          <p className="text-xs text-muted-foreground">Imported rows become a local campaign. Email lookup and live sending are disabled.</p>
          {importedCount !== null && <p className="flex items-center gap-2 text-sm text-primary"><Check className="size-4" aria-hidden="true" />{importedCount} prospects imported.</p>}
        </div>
      </section>

      <section className="rounded-lg border border-border bg-card p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground"><Mail className="size-5" aria-hidden="true" /></span>
          <div>
            <h2 className="font-semibold">Email to CSV headers</h2>
            <p className="mt-1 text-sm text-muted-foreground">Paste the column names from an email to make a blank CSV.</p>
          </div>
        </div>
        <div className="mt-6 space-y-3">
          <Label htmlFor="demo-column-email">Email text</Label>
          <Textarea
            id="demo-column-email"
            rows={5}
            value={emailText}
            onChange={(event) => onEmailText(event.target.value)}
            placeholder="Please create a CSV with these columns: Name, Email, SignupDate"
          />
          <Button type="button" variant="outline" onClick={onExtract} className="gap-2"><Sparkles className="size-4" aria-hidden="true" />Extract columns</Button>
          {headers.length > 0 && (
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex flex-wrap gap-2">
                {headers.map((header, index) => <Badge key={`${header}-${index}`} variant="secondary">{header}</Badge>)}
              </div>
              <code className="block overflow-x-auto rounded-md bg-muted px-3 py-2 text-xs">{makeCsv(headers, [])}</code>
              <Button type="button" onClick={onDownloadHeaders} className="gap-2"><ArrowDownToLine className="size-4" aria-hidden="true" />Download CSV</Button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function CalendarView({
  events,
  eventTitle,
  eventDate,
  onTitleChange,
  onDateChange,
  onSubmit,
  onDelete,
}: {
  events: DemoWorkspace["events"];
  eventTitle: string;
  eventDate: string;
  onTitleChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onDelete: (eventId: string) => void;
}) {
  const sortedEvents = [...events].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="rounded-lg border border-border bg-card">
        <div className="flex items-center gap-3 border-b border-border p-4 sm:px-5">
          <span className="grid size-10 place-items-center rounded-md bg-accent text-accent-foreground"><CalendarDays className="size-5" aria-hidden="true" /></span>
          <div><h2 className="font-semibold">Upcoming events</h2><p className="text-sm text-muted-foreground">{sortedEvents.length} saved in this browser</p></div>
        </div>
        <div className="divide-y divide-border">
          {sortedEvents.map((event) => (
            <div key={event.id} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground"><Clock3 className="size-4" aria-hidden="true" /></span>
                <div className="min-w-0"><p className="truncate text-sm font-medium">{event.title}</p><p className="mt-1 text-xs text-muted-foreground">{displayDate(event.startsAt)} · {event.kind}</p></div>
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${event.title}`} title="Delete event" onClick={() => onDelete(event.id)}><span aria-hidden="true">×</span></Button>
            </div>
          ))}
          {sortedEvents.length === 0 && <p className="px-5 py-14 text-center text-sm text-muted-foreground">No events yet.</p>}
        </div>
      </section>

      <form onSubmit={onSubmit} className="h-fit rounded-lg border border-border bg-card p-4 sm:p-5">
        <h2 className="font-semibold">Add an event</h2>
        <p className="mt-1 text-sm text-muted-foreground">A personal reminder saved in this browser.</p>
        <div className="mt-5 space-y-4">
          <div className="space-y-2"><Label htmlFor="demo-event-title">Event name</Label><Input id="demo-event-title" value={eventTitle} onChange={(event) => onTitleChange(event.target.value)} required placeholder="e.g. Follow up with the owner" /></div>
          <div className="space-y-2"><Label htmlFor="demo-event-date">Date and time</Label><Input id="demo-event-date" type="datetime-local" value={eventDate} onChange={(event) => onDateChange(event.target.value)} required /></div>
          <Button type="submit" className="w-full gap-2"><Plus className="size-4" aria-hidden="true" />Add event</Button>
        </div>
      </form>
    </div>
  );
}

function SettingsView() {
  return (
    <div className="max-w-3xl space-y-6">
      <section className="rounded-lg border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground"><Settings className="size-5" aria-hidden="true" /></span>
            <div><h2 className="font-semibold">Email sending</h2><p className="mt-1 text-sm text-muted-foreground">Your app password and mail settings are only available in your signed-in workspace.</p></div>
          </div>
          <Badge variant="outline" className="w-fit">Not connected in demo</Badge>
        </div>
      </section>
      <section className="rounded-lg border border-border bg-card p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground"><PhoneCall className="size-5" aria-hidden="true" /></span>
            <div><h2 className="font-semibold">GoHighLevel</h2><p className="mt-1 text-sm text-muted-foreground">Location keys and contact syncing remain private in your signed-in workspace.</p></div>
          </div>
          <Badge variant="outline" className="w-fit">Not connected in demo</Badge>
        </div>
      </section>
      <div className="flex flex-col gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div><p className="font-medium">Ready to use your saved campaigns?</p><p className="mt-1 text-sm text-muted-foreground">Sign in to open the private live workspace and integrations.</p></div>
        <Button asChild className="gap-2"><Link to="/auth" search={{ next: undefined }}>Open live workspace<ArrowRight className="size-4" aria-hidden="true" /></Link></Button>
      </div>
    </div>
  );
}

function ContactFact({ icon: Icon, value }: { icon: typeof Mail; value: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-md border border-border px-3 py-2.5 text-sm">
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="truncate">{value}</span>
    </div>
  );
}