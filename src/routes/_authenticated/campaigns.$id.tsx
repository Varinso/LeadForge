import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getCampaign,
  updateLeadStatus,
  generateLeadEmail,
  generateLeadCallScript,
  saveLeadDrafts,
  scoreCampaignLeads,
} from "@/lib/campaigns.functions";
import { ScoreBadge } from "@/components/score-badge";
import { syncLeadToGhl } from "@/lib/ghl.functions";
import { sendLeadEmail } from "@/lib/email.functions";
import { AppShell } from "@/components/app-shell";
import { CallLogPanel } from "@/components/call-log-panel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Download, Loader2, Mail, Phone, ExternalLink, Search, Copy, Sparkles, Send, PhoneCall, Gauge, Save, FileDown } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/campaigns/$id")({
  head: () => ({
    meta: [
      { title: "Campaign Prospects — LeadForge" },
      {
        name: "description",
        content: "Review, score, filter, and manage prospects in a private LeadForge campaign.",
      },
      { property: "og:title", content: "Campaign Prospects — LeadForge" },
      {
        property: "og:description",
        content: "Manage outreach drafts and prospect activity for your campaign.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CampaignDetail,
});

type Lead = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  category: string | null;
  ai_summary: string | null;
  outreach_hooks: string[] | null;
  email_subject: string | null;
  address?: string | null;
  email_body: string | null;
  call_script: string | null;
  status: string;
  ghl_contact_id: string | null;
  lead_score: number | null;
  score_tier: string | null;
  score_reasons: string[] | null;
  email_sent: boolean;
  called: boolean;
};

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  interested: "Interested",
  contacted: "Contacted",
  not_a_fit: "Not a fit",
};

function statusVariant(s: string) {
  switch (s) {
    case "interested":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
    case "contacted":
      return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
    case "not_a_fit":
      return "bg-muted text-muted-foreground";
    default:
      return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
  }
}

function CampaignDetail() {
  const { id } = Route.useParams();
  const fetchCampaign = useServerFn(getCampaign);
  const updateStatus = useServerFn(updateLeadStatus);
  const genEmail = useServerFn(generateLeadEmail);
  const genScript = useServerFn(generateLeadCallScript);
  const saveDrafts = useServerFn(saveLeadDrafts);
  const pushToGhl = useServerFn(syncLeadToGhl);
  const sendEmail = useServerFn(sendLeadEmail);
  const [sending, setSending] = useState(false);
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Lead | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [callScript, setCallScript] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generatingScript, setGeneratingScript] = useState(false);
  const [saving, setSaving] = useState(false);
  const [callLoading, setCallLoading] = useState(false);
  const [scoring, setScoring] = useState(false);
  const [tierFilter, setTierFilter] = useState<string>("all");
  const [websiteFilter, setWebsiteFilter] = useState<string>("all");
  const [emailFilter, setEmailFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"score" | "recent">("score");
  const runScoring = useServerFn(scoreCampaignLeads);
  const [bulkSync, setBulkSync] = useState<{ done: number; total: number } | null>(null);

  async function handleBulkGhl() {
    const all = ((qc.getQueryData(["campaign", id]) as { leads?: Lead[] } | undefined)?.leads ?? []) as (Lead & { ghl_contact_id?: string | null })[];
    const todo = all.filter((l) => !l.ghl_contact_id);
    if (!todo.length) return toast.info("All leads are already in GoHighLevel");
    let ok = 0, fail = 0, firstErr = "";
    setBulkSync({ done: 0, total: todo.length });
    for (let i = 0; i < todo.length; i++) {
      try { await pushToGhl({ data: { lead_id: todo[i].id } }); ok++; }
      catch (e) { fail++; if (!firstErr) firstErr = e instanceof Error ? e.message : String(e); if (/not configured/i.test(firstErr)) break; }
      setBulkSync({ done: i + 1, total: todo.length });
    }
    setBulkSync(null);
    qc.invalidateQueries({ queryKey: ["campaign", id] });
    if (fail) toast.error(`Synced ${ok}, failed ${fail}: ${firstErr}`);
    else toast.success(`Synced ${ok} leads to GoHighLevel`);
  }

  async function handleScoreLeads(rescoreAll: boolean) {
    setScoring(true);
    try {
      const res = await runScoring({ data: { campaign_id: id, rescore_all: rescoreAll } });
      if (res.total === 0) toast.info("All leads are already scored");
      else toast.success(`Scored ${res.scored} lead${res.scored === 1 ? "" : "s"}`);
      qc.invalidateQueries({ queryKey: ["campaign", id] });
      qc.invalidateQueries({ queryKey: ["top-prospects"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to score leads");
    } finally {
      setScoring(false);
    }
  }

  useEffect(() => {
    setEmailSubject(selected?.email_subject ?? "");
    setEmailBody(selected?.email_body ?? "");
    setCallScript(selected?.call_script ?? "");
  }, [selected]);

  async function handleGenerateScript() {
    if (!selected) return;
    setGeneratingScript(true);
    try {
      const res = await genScript({ data: { id: selected.id } });
      setCallScript(res.call_script);
      qc.invalidateQueries({ queryKey: ["campaign", id] });
      toast.success("Call script generated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to generate call script");
    } finally {
      setGeneratingScript(false);
    }
  }

  async function handleSaveDrafts() {
    if (!selected) return;
    setSaving(true);
    try {
      await saveDrafts({
        data: {
          id: selected.id,
          email_subject: emailSubject,
          email_body: emailBody,
          call_script: callScript,
        },
      });
      qc.invalidateQueries({ queryKey: ["campaign", id] });
      toast.success("Drafts saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save drafts");
    } finally {
      setSaving(false);
    }
  }

  function downloadFile(name: string, text: string, type = "text/plain") {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportLeadDrafts() {
    if (!selected) return;
    const slug = selected.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    const text = [
      selected.name,
      selected.category ? `Category: ${selected.category}` : "",
      selected.email ? `Email: ${selected.email}` : "",
      selected.phone ? `Phone: ${selected.phone}` : "",
      selected.website ? `Website: ${selected.website}` : "",
      selected.lead_score !== null ? `Lead score: ${selected.lead_score} (${selected.score_tier ?? ""})` : "",
      "",
      "=== WHY THIS LEAD ===",
      ...(selected.score_reasons ?? []).map((r) => `- ${r}`),
      "",
      "=== COLD EMAIL ===",
      `Subject: ${emailSubject}`,
      "",
      emailBody,
      "",
      "=== CALL SCRIPT ===",
      callScript,
      "",
    ]
      .filter((l) => l !== "")
      .join("\n");
    downloadFile(`${slug}-outreach.txt`, text);
  }

  async function handleGenerate() {
    if (!selected) return;
    setGenerating(true);
    try {
      const res = await genEmail({ data: { id: selected.id } });
      setEmailSubject(res.email_subject);
      setEmailBody(res.email_body);
      qc.invalidateQueries({ queryKey: ["campaign", id] });
      toast.success("Email draft generated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to generate email");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSendEmail() {
    if (!selected) return;
    if (!emailSubject.trim() || !emailBody.trim()) return toast.error("Add a subject and body first");
    setSending(true);
    try {
      await sendEmail({ data: { lead_id: selected.id, subject: emailSubject, body: emailBody } });
      toast.success(`Email sent to ${selected.email}`);
      qc.invalidateQueries({ queryKey: ["campaign"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Send failed");
    } finally {
      setSending(false);
    }
  }

  async function copyEmail() {
    await navigator.clipboard.writeText(`Subject: ${emailSubject}\n\n${emailBody}`);
    toast.success("Copied to clipboard");
  }

  async function handleCallViaGhl() {
    if (!selected) return;
    setCallLoading(true);
    try {
      const res = await pushToGhl({ data: { lead_id: selected.id } });
      window.open(res.contact_url, "_blank", "noopener,noreferrer");
      toast.success("Opened in GoHighLevel — click Call to bridge to your phone");
      qc.invalidateQueries({ queryKey: ["campaign", id] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to sync to GHL");
    } finally {
      setCallLoading(false);
    }
  }


  const query = useQuery({
    queryKey: ["campaign", id],
    queryFn: () => fetchCampaign({ data: { id } }),
    refetchInterval: (q) => {
      const status = (q.state.data as { campaign: { status: string } } | undefined)?.campaign.status;
      return status === "pending" || status === "scraping" ? 3000 : false;
    },
  });

  const filtered = useMemo(() => {
    const leads = (query.data?.leads ?? []) as Lead[];
    const rows = leads.filter((l) => {
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (tierFilter !== "all" && (l.score_tier ?? "unscored") !== tierFilter) return false;
      if (websiteFilter === "has" && !l.website) return false;
      if (websiteFilter === "missing" && l.website) return false;
      if (emailFilter === "has" && !l.email) return false;
      if (emailFilter === "missing" && l.email) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          l.name.toLowerCase().includes(q) ||
          l.email?.toLowerCase().includes(q) ||
          l.website?.toLowerCase().includes(q)
        );
      }
      return true;
    });
    if (sortBy === "score") {
      rows.sort((a, b) => (b.lead_score ?? -1) - (a.lead_score ?? -1));
    }
    return rows;
  }, [query.data, search, statusFilter, tierFilter, websiteFilter, emailFilter, sortBy]);

  async function changeStatus(lead: Lead, status: string) {
    try {
      await updateStatus({ data: { id: lead.id, status: status as never } });
      qc.invalidateQueries({ queryKey: ["campaign", id] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update");
    }
  }

  function exportCsv() {
    const leads = (query.data?.leads ?? []) as Lead[];
    const cityState = (addr?: string | null) => {
      const m = (addr ?? "").match(/,\s*([^,]+),\s*([A-Z]{2})\b/);
      return m ? [m[1].trim(), m[2]] : ["", ""];
    };
    const rows = [
      [
        "#", "First name", "Email Address", "Facebook ID", "Contact Number", "Office Address",
        "City", "State", "Miscellaneous (Facebook/Website)", "Pipeline", "Opportunity name", "Tag",
        "Score", "Tier", "Status", "Email Sent", "Called", "AI Summary", "Email Subject", "Email Body", "Call Script",
      ],
      ...leads.map((l, i) => {
        const [city, state] = cityState(l.address);
        return [
          i + 1, l.name, l.email ?? "", "", l.phone ?? "", l.address ?? "",
          city, state, l.website ?? "", "Marketing Pipeline", l.name, l.category ?? "",
          l.lead_score ?? "", l.score_tier ?? "", l.status,
          l.email_sent ? "Yes" : "No", l.called ? "Yes" : "No",
          l.ai_summary ?? "", l.email_subject ?? "", l.email_body ?? "", l.call_script ?? "",
        ];
      }),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${query.data?.campaign.name ?? "leads"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const campaign = query.data?.campaign;
  const isScraping = campaign?.status === "pending" || campaign?.status === "scraping";

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl p-8">
        <Link
          to="/dashboard"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to campaigns
        </Link>

        {campaign && (
          <div className="mb-6 flex items-end justify-between">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-semibold tracking-tight">{campaign.name}</h1>
                {isScraping && (
                  <Badge className="gap-1 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                    <Loader2 className="h-3 w-3 animate-spin" /> Scraping
                  </Badge>
                )}
                {campaign.status === "failed" && (
                  <Badge variant="destructive">Failed</Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {campaign.niche} · {campaign.location} · {filtered.length} of {campaign.max_leads} leads
              </p>
              {campaign.error_message && (
                <p className="mt-2 text-sm text-destructive">{campaign.error_message}</p>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleScoreLeads(true)}
                disabled={scoring}
                className="gap-2"
              >
                {scoring ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Gauge className="h-4 w-4" />
                )}
                Score leads
              </Button>
              <Button variant="outline" size="sm" onClick={handleBulkGhl} disabled={bulkSync !== null} className="gap-2">
                {bulkSync ? <Loader2 className="h-4 w-4 animate-spin" /> : <PhoneCall className="h-4 w-4" />}
                {bulkSync ? `Syncing ${bulkSync.done}/${bulkSync.total}` : "Sync all to GHL"}
              </Button>
              <Button variant="outline" size="sm" onClick={exportCsv} className="gap-2">
                <Download className="h-4 w-4" /> Export CSV
              </Button>
            </div>
          </div>
        )}

        <div className="mb-4 flex flex-wrap gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search leads…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={tierFilter} onValueChange={setTierFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All scores</SelectItem>
              <SelectItem value="hot">Hot (80+)</SelectItem>
              <SelectItem value="warm">Warm (60-79)</SelectItem>
              <SelectItem value="cool">Cool (40-59)</SelectItem>
              <SelectItem value="cold">Cold (&lt;40)</SelectItem>
              <SelectItem value="unscored">Unscored</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as "score" | "recent")}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="score">Sort: Lead score</SelectItem>
              <SelectItem value="recent">Sort: Newest</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(STATUS_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={websiteFilter} onValueChange={setWebsiteFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All websites</SelectItem>
              <SelectItem value="has">Has website</SelectItem>
              <SelectItem value="missing">No website</SelectItem>
            </SelectContent>
          </Select>
          <Select value={emailFilter} onValueChange={setEmailFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All emails</SelectItem>
              <SelectItem value="has">Has email</SelectItem>
              <SelectItem value="missing">No email</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Score</th>
                <th className="px-4 py-3 font-medium">Business</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">AI Summary</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((lead) => (
                <tr
                  key={lead.id}
                  onClick={() => setSelected(lead)}
                  className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/30"
                >
                  <td className="px-4 py-3">
                    <ScoreBadge score={lead.lead_score} tier={lead.score_tier} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{lead.name}</div>
                    {lead.website && (
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <ExternalLink className="h-3 w-3" />
                        <span className="truncate">{new URL(lead.website).hostname.replace(/^www\./, "")}</span>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="space-y-1 text-xs">
                      {lead.email && <div className="flex items-center gap-1"><Mail className="h-3 w-3" />{lead.email}</div>}
                      {lead.phone && <div className="flex items-center gap-1"><Phone className="h-3 w-3" />{lead.phone}</div>}
                      {!lead.email && !lead.phone && <span className="text-muted-foreground">—</span>}
                    </div>
                  </td>
                  <td className="max-w-md px-4 py-3">
                    <p className="line-clamp-2 text-muted-foreground">
                      {lead.ai_summary ?? <span className="italic">Generating…</span>}
                    </p>
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <Select value={lead.status} onValueChange={(v) => changeStatus(lead, v)}>
                      <SelectTrigger className={`h-8 w-32 ${statusVariant(lead.status)} border-0`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(STATUS_LABELS).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center text-muted-foreground">
                    {isScraping ? (
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span>Scraping leads… they'll appear here as they're found.</span>
                      </div>
                    ) : (
                      "No leads match your filters."
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl lg:max-w-4xl">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.name}</SheetTitle>
                <SheetDescription>{selected.category}</SheetDescription>
              </SheetHeader>
              <div className="mt-6 space-y-6 px-4 pb-8">
                <div className="space-y-2">
                  {selected.website && (
                    <a
                      href={selected.website}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-sm text-primary hover:underline"
                    >
                      <ExternalLink className="h-4 w-4" /> {selected.website}
                    </a>
                  )}
                  {selected.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-muted-foreground" /> {selected.email}
                    </div>
                  )}
                  {selected.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" /> {selected.phone}
                    </div>
                  )}
                </div>

                {selected.phone && (
                  <Button
                    onClick={handleCallViaGhl}
                    disabled={callLoading}
                    className="w-full gap-2"
                  >
                    {callLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <PhoneCall className="h-4 w-4" />}
                    {selected.ghl_contact_id ? "Open in GoHighLevel & call" : "Send to GoHighLevel & call"}
                  </Button>
                )}

                <CallLogPanel leadId={selected.id} campaignQueryKey={["campaign", id]} />

                {selected.lead_score !== null && selected.lead_score !== undefined && (
                  <div className="rounded-xl border border-border bg-muted/30 p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Lead score
                      </h4>
                      <ScoreBadge score={selected.lead_score} tier={selected.score_tier} />
                    </div>
                    {selected.score_reasons && selected.score_reasons.length > 0 && (
                      <ul className="mt-3 space-y-1.5 text-sm">
                        {selected.score_reasons.map((r, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="text-primary">•</span>
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {selected.ai_summary && (
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      AI Summary
                    </h4>
                    <p className="text-sm leading-relaxed">{selected.ai_summary}</p>
                  </div>
                )}

                {selected.outreach_hooks && selected.outreach_hooks.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Cold outreach hooks
                    </h4>
                    <ul className="space-y-2">
                      {selected.outreach_hooks.map((h, i) => (
                        <li key={i} className="rounded-md border border-border bg-muted/30 p-3 text-sm">
                          {h}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Cold email draft
                    </h4>
                    <Button size="sm" variant="ghost" onClick={handleGenerate} disabled={generating} className="h-7 gap-1.5 text-xs">
                      {generating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                      {emailBody ? "Regenerate" : "Generate"}
                    </Button>
                  </div>
                  {emailBody || emailSubject ? (
                    <div className="space-y-2">
                      <Input
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        placeholder="Subject line"
                        className="text-sm"
                      />
                      <Textarea
                        value={emailBody}
                        onChange={(e) => setEmailBody(e.target.value)}
                        rows={10}
                        className="text-sm leading-relaxed"
                      />
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={copyEmail} className="gap-1.5">
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </Button>
                        {selected.email && (
                          <Button size="sm" onClick={handleSendEmail} disabled={sending} className="gap-1.5">
                            {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} Send email
                          </Button>
                        )}
                        {selected.email && (
                          <Button size="sm" variant="outline" asChild className="gap-1.5">
                            <a
                              href={`mailto:${selected.email}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`}
                            >
                              <Mail className="h-3.5 w-3.5" /> Open in mail
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                      {generating ? "Generating personalized draft…" : "No draft yet. Click Generate to create one."}
                    </p>
                  )}
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Cold call script
                    </h4>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleGenerateScript}
                      disabled={generatingScript}
                      className="h-7 gap-1.5 text-xs"
                    >
                      {generatingScript ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Sparkles className="h-3 w-3" />
                      )}
                      {callScript ? "Regenerate" : "Generate"}
                    </Button>
                  </div>
                  {callScript ? (
                    <div className="space-y-2">
                      <Textarea
                        value={callScript}
                        onChange={(e) => setCallScript(e.target.value)}
                        rows={14}
                        className="text-sm leading-relaxed"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await navigator.clipboard.writeText(callScript);
                          toast.success("Call script copied");
                        }}
                        className="gap-1.5"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy script
                      </Button>
                    </div>
                  ) : (
                    <p className="rounded-md border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                      {generatingScript
                        ? "Writing a script from this lead's score reasons…"
                        : "No script yet. Generate one built from this lead's score reasons."}
                    </p>
                  )}
                </div>

                <div className="flex gap-2 border-t border-border pt-4">
                  <Button onClick={handleSaveDrafts} disabled={saving} className="gap-1.5">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save drafts
                  </Button>
                  <Button variant="outline" onClick={exportLeadDrafts} className="gap-1.5">
                    <FileDown className="h-4 w-4" /> Export drafts
                  </Button>
                </div>
              </div>
            </>

          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
