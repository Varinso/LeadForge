import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { deleteCampaign, listCampaigns } from "@/lib/campaigns.functions";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ArrowRight, Loader2, Plus, Search, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/campaigns/")({
  component: CampaignsPage,
  head: () => ({
    meta: [
      { title: "Campaigns — LeadForge" },
      { name: "description", content: "Browse and manage all of your prospecting campaigns." },
      { property: "og:title", content: "Campaigns — LeadForge" },
      { property: "og:description", content: "Track campaign status, lead counts, and collection progress." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function campaignStatusLabel(status: string) {
  if (status === "pending") return "Queued";
  if (status === "scraping") return "Collecting";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function CampaignsPage() {
  const fetchCampaigns = useServerFn(listCampaigns);
  const removeCampaign = useServerFn(deleteCampaign);
  const queryClient = useQueryClient();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const query = useQuery({
    queryKey: ["campaigns"],
    queryFn: () => fetchCampaigns(),
    refetchInterval: (state) => {
      const campaigns = state.state.data as Array<{ status: string }> | undefined;
      return campaigns?.some((campaign) => campaign.status === "pending" || campaign.status === "scraping")
        ? 3000
        : false;
    },
  });

  const visibleCampaigns = useMemo(() => {
    const queryText = search.trim().toLowerCase();
    return (query.data ?? []).filter((campaign) => {
      const matchesSearch =
        !queryText ||
        [campaign.name, campaign.niche, campaign.location].some((value) => value.toLowerCase().includes(queryText));
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "running"
          ? campaign.status === "pending" || campaign.status === "scraping"
          : campaign.status === statusFilter);
      return matchesSearch && matchesStatus;
    });
  }, [query.data, search, statusFilter]);

  const totalLeads = (query.data ?? []).reduce(
    (total, campaign) => total + (campaign.leads?.[0]?.count ?? 0),
    0,
  );

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await removeCampaign({ data: { id: pendingDelete.id } });
      toast.success(`Deleted "${pendingDelete.name}"`);
      setPendingDelete(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["campaigns"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] }),
        queryClient.invalidateQueries({ queryKey: ["top-prospects"] }),
        queryClient.invalidateQueries({ queryKey: ["leads"] }),
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete campaign");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] p-6 lg:p-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Campaigns</h1>
            <p className="mt-1 text-sm text-muted-foreground">All prospecting campaigns and their collection status.</p>
          </div>
          <Button asChild className="gap-2">
            <Link to="/campaigns/new"><Plus className="h-4 w-4" /> New campaign</Link>
          </Button>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <p className="text-xs text-muted-foreground">Campaigns</p>
            <p className="mt-1 text-xl font-semibold">{query.data?.length ?? "—"}</p>
          </div>
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <p className="text-xs text-muted-foreground">Collected leads</p>
            <p className="mt-1 text-xl font-semibold">{query.data ? totalLeads : "—"}</p>
          </div>
        </div>

        <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search campaigns" className="pl-9" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger aria-label="Filter campaigns by status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="running">Running</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <section className="overflow-hidden rounded-lg border border-border bg-card" aria-label="Campaign list">
          {query.isLoading ? (
            <div className="flex justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : query.error ? (
            <p role="alert" className="px-5 py-12 text-center text-sm text-destructive">Could not load campaigns.</p>
          ) : visibleCampaigns.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <h2 className="font-semibold">{query.data?.length ? "No matching campaigns" : "No campaigns yet"}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {query.data?.length ? "Try a different search or status." : "Start a campaign to collect your first prospects."}
              </p>
              {!query.data?.length && <Button asChild className="mt-4"><Link to="/campaigns/new">Create a campaign</Link></Button>}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {visibleCampaigns.map((campaign) => {
                const leadCount = campaign.leads?.[0]?.count ?? 0;
                const isRunning = campaign.status === "pending" || campaign.status === "scraping";
                return (
                  <article key={campaign.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:px-5">
                    <Link
                      to="/campaigns/$id"
                      params={{ id: campaign.id }}
                      onMouseEnter={() => router.preloadRoute({ to: "/campaigns/$id", params: { id: campaign.id } })}
                      className="group min-w-0 flex-1"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-medium group-hover:text-primary">{campaign.name}</h2>
                        <Badge variant="outline" className={isRunning ? "border-primary/40 text-primary" : "border-border text-muted-foreground"}>
                          {isRunning && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                          {campaignStatusLabel(campaign.status)}
                        </Badge>
                      </div>
                      <p className="mt-1 truncate text-sm text-muted-foreground">{campaign.niche} · {campaign.location}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {leadCount} / {campaign.max_leads} leads · Created {formatDistanceToNow(new Date(campaign.created_at), { addSuffix: true })}
                      </p>
                      {campaign.error_message && <p className="mt-2 text-xs text-destructive">{campaign.error_message}</p>}
                    </Link>
                    <div className="flex items-center gap-2 sm:shrink-0">
                      <Button asChild variant="outline" size="sm" className="gap-2">
                        <Link to="/campaigns/$id" params={{ id: campaign.id }}>Open campaign <ArrowRight className="h-4 w-4" /></Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete campaign ${campaign.name}`}
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => setPendingDelete({ id: campaign.id, name: campaign.name })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this campaign?</AlertDialogTitle>
            <AlertDialogDescription>
              “{pendingDelete?.name}” and its leads, call logs, and email history will be permanently removed. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={deleting} onClick={(event) => { event.preventDefault(); void confirmDelete(); }}>
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}