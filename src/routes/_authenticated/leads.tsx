import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { listCampaigns, listLeads } from "@/lib/campaigns.functions";
import { AppShell } from "@/components/app-shell";
import { ScoreBadge } from "@/components/score-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowRight, Check, Globe, Loader2, Mail, Phone, Search, X } from "lucide-react";

export const Route = createFileRoute("/_authenticated/leads")({
  component: LeadsPage,
  head: () => ({
    meta: [
      { title: "Leads — LeadForge" },
      { name: "description", content: "Search and filter collected leads across all of your campaigns." },
      { property: "og:title", content: "Leads — LeadForge" },
      { property: "og:description", content: "Review lead scores, contact details, statuses, and campaign activity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  interested: "Interested",
  contacted: "Contacted",
  not_a_fit: "Not a fit",
};

function LeadsPage() {
  const fetchLeads = useServerFn(listLeads);
  const fetchCampaigns = useServerFn(listCampaigns);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [campaignFilter, setCampaignFilter] = useState("all");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const campaignsQuery = useQuery({ queryKey: ["campaigns"], queryFn: () => fetchCampaigns() });
  const leadsQuery = useQuery({
    queryKey: ["leads"],
    queryFn: () => fetchLeads(),
    refetchInterval: () =>
      campaignsQuery.data?.some((campaign) => campaign.status === "pending" || campaign.status === "scraping")
        ? 3000
        : false,
  });

  const visibleLeads = useMemo(() => {
    const queryText = search.trim().toLowerCase();
    return (leadsQuery.data ?? []).filter((lead) => {
      const campaignName = lead.campaigns?.name ?? "";
      const matchesSearch =
        !queryText ||
        [lead.name, lead.email ?? "", lead.phone ?? "", lead.website ?? "", lead.address ?? "", lead.category ?? "", campaignName]
          .some((value) => value.toLowerCase().includes(queryText));
      const matchesStatus = statusFilter === "all" || lead.status === statusFilter;
      const matchesCampaign = campaignFilter === "all" || lead.campaign_id === campaignFilter;
      return matchesSearch && matchesStatus && matchesCampaign;
    });
  }, [campaignFilter, leadsQuery.data, search, statusFilter]);

  const hotCount = (leadsQuery.data ?? []).filter((lead) => (lead.lead_score ?? 0) >= 80).length;
  const selectedLead = (leadsQuery.data ?? []).find((lead) => lead.id === selectedLeadId) ?? null;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1500px] p-6 lg:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Leads</h1>
          <p className="mt-1 text-sm text-muted-foreground">All collected leads across your campaigns.</p>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <p className="text-xs text-muted-foreground">All leads</p>
            <p className="mt-1 text-xl font-semibold">{leadsQuery.data?.length ?? "—"}</p>
          </div>
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <p className="text-xs text-muted-foreground">High-fit leads</p>
            <p className="mt-1 text-xl font-semibold">{leadsQuery.data ? hotCount : "—"}</p>
          </div>
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <p className="text-xs text-muted-foreground">Currently shown</p>
            <p className="mt-1 text-xl font-semibold">{leadsQuery.data ? visibleLeads.length : "—"}</p>
          </div>
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_240px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search businesses, contacts, websites" className="pl-9" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger aria-label="Filter leads by status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {Object.entries(STATUS_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={campaignFilter} onValueChange={setCampaignFilter}>
            <SelectTrigger aria-label="Filter leads by campaign"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All campaigns</SelectItem>
              {(campaignsQuery.data ?? []).map((campaign) => (
                <SelectItem key={campaign.id} value={campaign.id}>{campaign.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <section className="overflow-hidden rounded-lg border border-border bg-card" aria-label="Lead list">
          {leadsQuery.isLoading ? (
            <div className="flex justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : leadsQuery.error ? (
            <p role="alert" className="px-5 py-12 text-center text-sm text-destructive">Could not load leads.</p>
          ) : visibleLeads.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <h2 className="font-semibold">{leadsQuery.data?.length ? "No matching leads" : "No leads collected yet"}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {leadsQuery.data?.length ? "Try changing the status, campaign, or search." : "Collected leads will appear here."}
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-border lg:hidden">
                {visibleLeads.map((lead) => (
                  <article key={lead.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Button type="button" variant="link" className="h-auto justify-start p-0 text-left font-semibold" onClick={() => setSelectedLeadId(lead.id)}>
                          {lead.name}<ArrowRight className="ml-1 h-3.5 w-3.5" />
                        </Button>
                        <p className="mt-1 truncate text-xs text-muted-foreground">{lead.campaigns?.name ?? "Campaign"}</p>
                      </div>
                      <ScoreBadge score={lead.lead_score} tier={lead.score_tier} />
                    </div>
                    <div className="space-y-1 text-xs text-muted-foreground">
                      {lead.email && <p className="flex min-w-0 items-center gap-2"><Mail className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{lead.email}</span></p>}
                      {lead.phone && <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0" />{lead.phone}</p>}
                      {lead.website && <p className="flex min-w-0 items-center gap-2"><Globe className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{lead.website}</span></p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{STATUS_LABELS[lead.status] ?? lead.status}</Badge>
                      <Badge variant="secondary" className="gap-1"><Mail className="h-3 w-3" />{lead.email_sent ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}</Badge>
                      <Badge variant="secondary" className="gap-1"><Phone className="h-3 w-3" />{lead.called ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}</Badge>
                    </div>
                    {lead.ai_summary && <p className="line-clamp-2 text-xs text-muted-foreground">{lead.ai_summary}</p>}
                  </article>
                ))}
              </div>

              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1120px] text-sm">
                  <thead className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Business</th>
                      <th className="px-4 py-3 font-medium">Campaign</th>
                      <th className="px-4 py-3 font-medium">Contact</th>
                      <th className="px-4 py-3 font-medium">Lead score</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Email sent</th>
                      <th className="px-4 py-3 font-medium">Called</th>
                      <th className="px-4 py-3 font-medium">AI summary</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {visibleLeads.map((lead) => (
                      <tr key={lead.id} className="align-top hover:bg-muted/30">
                        <td className="max-w-64 px-4 py-3">
                          <Button type="button" variant="link" className="h-auto justify-start p-0 text-left font-medium" onClick={() => setSelectedLeadId(lead.id)}>
                            {lead.name}<ArrowRight className="ml-1 h-3.5 w-3.5" />
                          </Button>
                          <p className="mt-1 truncate text-xs text-muted-foreground">{lead.website ?? lead.address ?? "—"}</p>
                        </td>
                        <td className="max-w-48 px-4 py-3">{lead.campaigns?.name ?? "Campaign"}</td>
                        <td className="max-w-56 space-y-1 px-4 py-3 text-xs">
                          {lead.email && <p className="truncate">{lead.email}</p>}
                          {lead.phone && <p className="text-muted-foreground">{lead.phone}</p>}
                          {!lead.email && !lead.phone && <span className="text-muted-foreground">—</span>}
                        </td>
                        <td className="px-4 py-3"><ScoreBadge score={lead.lead_score} tier={lead.score_tier} /></td>
                        <td className="px-4 py-3"><Badge variant="outline">{STATUS_LABELS[lead.status] ?? lead.status}</Badge></td>
                        <td className="px-4 py-3 text-muted-foreground">{lead.email_sent ? "Yes" : "No"}</td>
                        <td className="px-4 py-3 text-muted-foreground">{lead.called ? "Yes" : "No"}</td>
                        <td className="max-w-72 px-4 py-3"><p className="line-clamp-2 text-xs text-muted-foreground">{lead.ai_summary ?? "—"}</p></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>
      <Sheet open={Boolean(selectedLead)} onOpenChange={(open) => !open && setSelectedLeadId(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          {selectedLead && (
            <>
              <SheetHeader className="pr-8">
                <SheetTitle>{selectedLead.name}</SheetTitle>
                <SheetDescription>
                  {selectedLead.campaigns?.name ?? "Campaign"} · {selectedLead.category ?? "Prospect"}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-6 space-y-6 px-1 pb-8">
                <div className="flex flex-wrap items-center gap-2">
                  <ScoreBadge score={selectedLead.lead_score} tier={selectedLead.score_tier} />
                  <Badge variant="outline">{STATUS_LABELS[selectedLead.status] ?? selectedLead.status}</Badge>
                  <Badge variant="secondary">Email {selectedLead.email_sent ? "sent" : "not sent"}</Badge>
                  <Badge variant="secondary">Call {selectedLead.called ? "logged" : "not logged"}</Badge>
                </div>
                <section className="space-y-3" aria-label="Contact information">
                  <h2 className="text-xs font-semibold uppercase text-muted-foreground">Contact information</h2>
                  <dl className="grid gap-3 sm:grid-cols-2">
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Email</dt>
                      <dd className="mt-1 break-words text-sm">{selectedLead.email || "Not available"}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Phone</dt>
                      <dd className="mt-1 break-words text-sm">{selectedLead.phone || "Not available"}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Website</dt>
                      <dd className="mt-1 break-words text-sm">{selectedLead.website || "Not available"}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Address</dt>
                      <dd className="mt-1 break-words text-sm">{selectedLead.address || "Not available"}</dd>
                    </div>
                  </dl>
                </section>
                {selectedLead.ai_summary && (
                  <section className="space-y-2">
                    <h2 className="text-xs font-semibold uppercase text-muted-foreground">AI summary</h2>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{selectedLead.ai_summary}</p>
                  </section>
                )}
                {(selectedLead.email_subject || selectedLead.email_body) && (
                  <section className="space-y-2">
                    <h2 className="text-xs font-semibold uppercase text-muted-foreground">Email draft</h2>
                    {selectedLead.email_subject && <p className="text-sm font-medium">{selectedLead.email_subject}</p>}
                    {selectedLead.email_body && <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{selectedLead.email_body}</p>}
                  </section>
                )}
                {selectedLead.call_script && (
                  <section className="space-y-2">
                    <h2 className="text-xs font-semibold uppercase text-muted-foreground">Call script</h2>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{selectedLead.call_script}</p>
                  </section>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}