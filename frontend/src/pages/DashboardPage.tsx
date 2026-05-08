import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownUp, Car, CheckCircle2, Download, Eye, Loader2, Paperclip, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";

import { ClaimStatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, type Claim, type ClaimStatus } from "@/lib/api";
import { claimSchema } from "@/lib/validators";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

type ClaimValues = z.infer<typeof claimSchema>;
type SortKey = "claim_number" | "insured_name" | "date_of_loss" | "claim_status" | "updated_at";

const statusOptions: Array<{ label: string; value: ClaimStatus | "all" }> = [
  { label: "All statuses", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Processing", value: "processing" },
  { label: "Review", value: "review" },
  { label: "Complete", value: "complete" }
];

const DRAFT_KEY = "claimflow-new-claim-draft";

export function DashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<ClaimStatus | "all">("all");
  const [sortKey, setSortKey] = useState<SortKey>("updated_at");

  const form = useForm<ClaimValues>({
    resolver: zodResolver(claimSchema),
    defaultValues: {
      claim_number: "",
      insured_name: "",
      date_of_loss: "",
      policy_number: "",
      vehicle_make: "",
      vehicle_model: "",
      vehicle_vin: ""
    }
  });

  // Load from draft
  useEffect(() => {
    const saved = localStorage.getItem(DRAFT_KEY);
    if (saved) {
      try {
        form.reset(JSON.parse(saved));
      } catch {
        // ignore
      }
    }
  }, [form]);

  // Save draft on change
  useEffect(() => {
    const subscription = form.watch((value) => {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(value));
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const statsQuery = useQuery({ queryKey: ["dashboard-stats"], queryFn: api.stats });
  const claimsQuery = useQuery({
    queryKey: ["claims", statusFilter],
    queryFn: () => api.claims({ status: statusFilter === "all" ? undefined : statusFilter, limit: 100 })
  });

  const createMutation = useMutation({
    mutationFn: api.createClaim,
    onSuccess: (claim, variables, context: { uploadFiles?: boolean } | undefined) => {
      queryClient.invalidateQueries({ queryKey: ["claims"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      localStorage.removeItem(DRAFT_KEY);
      form.reset();
      setOpen(false);
      if (context?.uploadFiles) {
        toast.success("Claim created. Redirecting to upload files.");
        navigate(`/claims/${claim.id}`); // This will open the claim page where they can upload
      } else {
        toast.success("Claim created");
        navigate(`/claims/${claim.id}`);
      }
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not create claim")
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) => api.updateClaim(id, { claim_status: "complete" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["claims"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast.success("Claim marked complete");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not complete claim")
  });

  const sortedClaims = useMemo(() => {
    const claims = claimsQuery.data?.items ?? [];
    return [...claims].sort((a, b) => compareClaims(a, b, sortKey));
  }, [claimsQuery.data?.items, sortKey]);

  function onSubmit(values: ClaimValues) {
    createMutation.mutate(cleanClaimPayload(values), { uploadFiles: false } as unknown as Parameters<typeof createMutation.mutate>[1]);
  }

  function onCreateAndUpload() {
    form.handleSubmit((values) => {
      createMutation.mutate(cleanClaimPayload(values), { uploadFiles: true } as unknown as Parameters<typeof createMutation.mutate>[1]);
    })();
  }

  return (
    <div className="space-y-6 pb-16 md:pb-0 font-mono">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white font-sans uppercase">Claims Operations</h1>
          <p className="text-[10px] font-medium text-zinc-500 mt-1 uppercase tracking-widest">Open claims, AI status, and review queue.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger>
            <Button type="button" className="rounded-sm bg-zinc-100 text-zinc-900 hover:bg-white transition-all text-xs font-bold uppercase tracking-widest h-8 px-4">
              <Plus className="h-3.5 w-3.5 mr-2" />
              Initialize Claim
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Claim</DialogTitle>
              <DialogDescription>
                Step 1 of 4: Claim info → Upload files → AI Review → Complete
              </DialogDescription>
            </DialogHeader>
            <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={form.handleSubmit(onSubmit)}>
              <Field label="Claim number" required error={form.formState.errors.claim_number?.message}>
                <Input {...form.register("claim_number")} />
              </Field>
              <Field label="Insured name" required error={form.formState.errors.insured_name?.message}>
                <Input {...form.register("insured_name")} />
              </Field>
              <Field label="Date of loss" required error={form.formState.errors.date_of_loss?.message}>
                <Input type="date" {...form.register("date_of_loss")} />
              </Field>
              <Field label="Policy number">
                <Input {...form.register("policy_number")} />
              </Field>
              <Field label="Vehicle year">
                <select
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  {...form.register("vehicle_year", { setValueAs: (v) => v === "" ? undefined : parseInt(v, 10) })}
                >
                  <option value="">Select year</option>
                  {Array.from({ length: 37 }, (_, i) => 2026 - i).map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </Field>
              <Field label="Vehicle make">
                <Input {...form.register("vehicle_make")} />
              </Field>
              <Field label="Vehicle model">
                <Input {...form.register("vehicle_model")} />
              </Field>
              <Field label="VIN">
                <Input {...form.register("vehicle_vin")} />
              </Field>
              <div className="sm:col-span-2 flex justify-end gap-2 mt-4">
                <Button type="submit" variant="outline" disabled={createMutation.isPending}>
                  Create claim
                </Button>
                <Button type="button" onClick={onCreateAndUpload} disabled={createMutation.isPending}>
                  {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Create & upload files
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-px bg-zinc-800 border border-zinc-800 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          label="Review_Queue" 
          value={statsQuery.data?.review_claims} 
          loading={statsQuery.isLoading} 
          color="amber" 
        />
        <StatCard 
          label="Processed_24H" 
          value={statsQuery.data?.processed_today} 
          loading={statsQuery.isLoading} 
          color="blue" 
        />
        <StatCard 
          label="Est_Liability" 
          value={statsQuery.data?.est_value_pipeline ? formatCurrency(statsQuery.data.est_value_pipeline) : 0} 
          subtext={!statsQuery.data?.est_value_pipeline ? "Add estimates to see value" : undefined}
          loading={statsQuery.isLoading} 
          color="emerald" 
        />
        <StatCard 
          label="Avg_Process_Time" 
          value={statsQuery.data?.avg_processing_minutes ? `${Math.round(statsQuery.data.avg_processing_minutes)} min` : "—"} 
          loading={statsQuery.isLoading} 
          color="slate" 
        />
      </div>

      <Card className="rounded-none border-zinc-800 bg-[#000000]">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-800/60 pb-3 bg-[#09090b]">
          <CardTitle className="font-semibold text-zinc-100 text-xs uppercase tracking-widest">Active Claims Pipeline</CardTitle>
          <div className="flex flex-wrap items-center gap-1 mt-3 sm:mt-0 bg-zinc-900 border border-zinc-800 p-0.5">
            {statusOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setStatusFilter(option.value as ClaimStatus | "all")}
                className={cn(
                  "px-3 py-1 text-[10px] font-medium transition-colors uppercase tracking-widest",
                  statusFilter === option.value
                    ? "bg-zinc-800 text-white"
                    : "bg-transparent text-zinc-500 hover:bg-zinc-800/50 hover:text-zinc-300"
                )}
              >
                {option.label === "All statuses" ? "All" : option.label}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {claimsQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-b border-zinc-800 bg-[#09090b] hover:bg-[#09090b]">
                  <TableHead className="w-[40px] px-2"></TableHead>
                  <SortableHead label="ID" sortKey="claim_number" active={sortKey} onSort={setSortKey} />
                  <SortableHead label="Insured" sortKey="insured_name" active={sortKey} onSort={setSortKey} />
                  <SortableHead label="Date" sortKey="date_of_loss" active={sortKey} onSort={setSortKey} />
                  <SortableHead label="Status" sortKey="claim_status" active={sortKey} onSort={setSortKey} />
                  <TableHead className="font-medium text-zinc-500 text-[10px] uppercase tracking-widest">Liability</TableHead>
                  <SortableHead label="Modified" sortKey="updated_at" active={sortKey} onSort={setSortKey} />
                  <TableHead className="text-right font-medium text-zinc-500 text-[10px] uppercase tracking-widest">Sys_Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedClaims.map((claim) => (
                  <TableRow key={claim.id} className="border-b border-zinc-800/50 hover:bg-zinc-900 transition-colors duration-0 group">
                    <TableCell className="px-2">
                      <div className="flex h-6 w-6 items-center justify-center bg-[#121214] border border-zinc-800">
                        <Car className="h-3 w-3 text-zinc-600" />
                      </div>
                    </TableCell>
                    <TableCell>
                      <Link className="font-medium text-zinc-300 hover:text-white transition-colors text-xs" to={`/claims/${claim.id}`}>
                        {claim.claim_number}
                      </Link>
                    </TableCell>
                    <TableCell className="font-medium text-xs text-zinc-400">{claim.insured_name}</TableCell>
                    <TableCell className="text-[10px] text-zinc-500">{formatDate(claim.date_of_loss)}</TableCell>
                    <TableCell>
                      <ClaimStatusBadge status={claim.claim_status} />
                    </TableCell>
                    <TableCell className="font-medium text-xs text-zinc-300 font-sans">{formatCurrency(claim.total_estimated_cost)}</TableCell>
                    <TableCell className="text-[10px] text-zinc-500">{formatDate(claim.updated_at)}</TableCell>
                    <TableCell className="text-right py-1">
                      <div className="flex justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" title="View" asChild className="h-6 w-6 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-sm">
                          <Link to={`/claims/${claim.id}`}><Eye className="h-3 w-3" /></Link>
                        </Button>
                        <Button variant="ghost" size="icon" title="Upload" asChild className="h-6 w-6 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-sm">
                          <Link to={`/claims/${claim.id}`}><Paperclip className="h-3 w-3" /></Link>
                        </Button>
                        <Button variant="ghost" size="icon" title="Export" asChild className="h-6 w-6 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-sm" disabled={claim.claim_status !== "complete"}>
                          <Link to={`/claims/${claim.id}`}><Download className="h-3 w-3" /></Link>
                        </Button>
                        {claim.claim_status === "review" && (
                          <Button variant="ghost" size="icon" title="Complete" className="h-6 w-6 text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-sm" onClick={() => completeMutation.mutate(claim.id)}>
                            <CheckCircle2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!sortedClaims.length && (
                  <TableRow>
                    <TableCell colSpan={8} className="h-48 text-center">
                      <div className="flex flex-col items-center justify-center gap-4">
                        <Car className="h-8 w-8 text-zinc-800" />
                        <div className="space-y-1">
                          <h3 className="text-sm text-zinc-400">NO_DATA_FOUND</h3>
                        </div>
                        <Button onClick={() => setOpen(true)} className="bg-zinc-100 text-zinc-900 hover:bg-white rounded-sm text-xs h-8">
                          <Plus className="h-3.5 w-3.5 mr-2" />
                          Initialize Claim
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, error, required, children }: { label: string; error?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label>
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function StatCard({ label, value, subtext, loading, color }: { label: string; value?: string | number | null; subtext?: string; loading: boolean; color: "amber" | "blue" | "emerald" | "slate" }) {
  const borderMap = {
    amber: "border-l-amber-500",
    blue: "border-l-blue-500",
    emerald: "border-l-emerald-500",
    slate: "border-l-zinc-700"
  };
  
  let leftBorder = borderMap[color];
  if ((color === "amber" || color === "emerald") && (value === 0 || value === "0" || value === "$0.00" || value === undefined)) {
    leftBorder = "border-l-zinc-800";
  }

  return (
    <Card className={cn("rounded-none border-none bg-[#09090b] border-l-2", leftBorder)}>
      <CardHeader className="pb-1 pt-5">
        <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? <Skeleton className="h-8 w-20 bg-zinc-800" /> : (
          <div>
            <p className="text-2xl font-bold tracking-tight text-zinc-100 font-sans">{value ?? 0}</p>
            {subtext && <p className="text-[9px] font-medium uppercase tracking-widest text-zinc-600 mt-1">{subtext}</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function SortableHead({
  label,
  sortKey,
  active,
  onSort
}: {
  label: string;
  sortKey: SortKey;
  active: SortKey;
  onSort: (key: SortKey) => void;
}) {
  return (
    <TableHead className="font-medium text-zinc-500 text-[10px] uppercase tracking-widest">
      <Button variant="ghost" className="h-6 px-1 -ml-1 hover:bg-zinc-800 hover:text-white rounded-sm text-[10px] uppercase tracking-widest" type="button" onClick={() => onSort(sortKey)}>
        {label}
        <ArrowDownUp className={active === sortKey ? "ml-1 h-2 w-2 text-zinc-300" : "ml-1 h-2 w-2 opacity-30"} />
      </Button>
    </TableHead>
  );
}

function compareClaims(a: Claim, b: Claim, key: SortKey) {
  const left = a[key] ?? "";
  const right = b[key] ?? "";
  return String(right).localeCompare(String(left), undefined, { numeric: true });
}

function cleanClaimPayload(values: ClaimValues) {
  return {
    ...values,
    date_of_loss: values.date_of_loss || null,
    policy_number: values.policy_number || null,
    vehicle_year: values.vehicle_year || null,
    vehicle_make: values.vehicle_make || null,
    vehicle_model: values.vehicle_model || null,
    vehicle_vin: values.vehicle_vin || null
  };
}
