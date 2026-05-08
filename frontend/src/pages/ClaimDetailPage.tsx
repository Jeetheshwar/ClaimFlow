import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Download, FileDown, FileImage, Loader2, Sparkles, RefreshCw, X } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

import { FileUploadDropzone } from "@/components/FileUploadDropzone";
import { ClaimStatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, type ClaimDetail, type ClaimFile, type DamageAssessment } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth";
import html2pdf from "html2pdf.js";

export function ClaimDetailPage() {
  const { claimId } = useParams<{ claimId: string }>();
  const queryClient = useQueryClient();
  const user = useAuthStore(state => state.user);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const claimQuery = useQuery({
    queryKey: ["claim", claimId],
    queryFn: () => api.claim(claimId!),
    enabled: Boolean(claimId),
    refetchInterval: (query) => {
      const claim = query.state.data as ClaimDetail | undefined;
      return claim?.files.some((file) => ["pending", "processing"].includes(file.processing_status)) ? 3000 : false;
    }
  });

  const submitMutation = useMutation({
    mutationFn: () => api.submitForProcessing(claimId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["claim", claimId] });
      toast.success("AI Processing queued");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not queue processing")
  });

  const completeMutation = useMutation({
    mutationFn: () => api.updateClaim(claimId!, { claim_status: "complete" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["claim", claimId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["claims"] });
      toast.success("Claim marked complete");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not complete claim")
  });

  if (claimQuery.isLoading) {
    return (
      <div className="space-y-4 max-w-7xl mx-auto px-4">
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-12 gap-6">
          <Skeleton className="col-span-7 h-96 w-full" />
          <Skeleton className="col-span-5 h-96 w-full" />
        </div>
      </div>
    );
  }

  if (!claimQuery.data) {
    return (
      <Card className="max-w-7xl mx-auto">
        <CardContent className="p-8 text-center">
          <p className="text-slate-500">Claim not found.</p>
          <Button asChild className="mt-4">
            <Link to="/dashboard">Back to dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const claim = claimQuery.data;
  const fileById = new Map(claim.files.map((file) => [file.id, file]));
  const photos = claim.files.filter(f => f.file_type === "damage_photo");

  async function downloadPdf() {
    try {
      toast.info("Generating PDF...");
      const element = document.getElementById("ai-results-container")?.cloneNode(true) as HTMLElement;
      if (!element) {
        toast.error("No AI results to export");
        return;
      }
      
      const wrapper = document.createElement("div");
      wrapper.style.padding = "20px";
      wrapper.style.fontFamily = "Inter, sans-serif";
      
      const header = document.createElement("div");
      header.innerHTML = `
        <h1 style="font-size: 24px; font-weight: bold; margin-bottom: 4px; color: #1e40af;">${user?.company_name || 'Independent Adjuster'}</h1>
        <p style="color: #64748b; margin-bottom: 20px;">Claim Report: ${claim.claim_number} | Insured: ${claim.insured_name}</p>
        <hr style="margin-bottom: 20px; border: 0; border-top: 1px solid #e2e8f0;" />
      `;
      wrapper.appendChild(header);
      wrapper.appendChild(element);

      const opt = {
        margin:       0.5,
        filename:     `${claim.claim_number}_Report.pdf`,
        image:        { type: 'jpeg' as const, quality: 0.98 },
        html2canvas:  { scale: 2 },
        jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' as const }
      };

      html2pdf().set(opt).from(wrapper).save().then(() => {
        toast.success("PDF generated successfully");
      });
    } catch (error) {
      toast.error("Export failed");
    }
  }

  function downloadCsv() {
    const headers = ["Damaged Area", "Damage Type", "Severity", "Confidence", "Estimated Cost"];
    const rows = claim.damage_assessments.map(a => [
      a.damaged_area,
      a.damage_type,
      a.severity_score,
      a.confidence_score,
      a.estimated_cost
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${claim.claim_number}_Assessments.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV downloaded");
  }

  const isProcessing = claim.files.some(f => ["pending", "processing"].includes(f.processing_status));

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* 55/45 Layout */}
      <div className="flex flex-col lg:flex-row gap-8">
        
        {/* LEFT PANEL (55%) */}
        <div className="lg:w-[55%] space-y-4">
          <Card className="rounded-none border-zinc-800 bg-[#000000] overflow-hidden">
            <div className="p-3 border-b border-zinc-800 bg-[#09090b] flex justify-between items-center">
              <h2 className="font-semibold text-zinc-100 flex items-center gap-2 text-xs uppercase tracking-widest"><FileImage className="h-4 w-4 text-zinc-400"/> Field Assets</h2>
            </div>
            <CardContent className="p-4 space-y-4">
              {photos.length > 0 ? (
                <>
                  <div className="w-full h-80 sm:h-[400px] bg-[#09090b] overflow-hidden border border-zinc-800 group relative flex items-center justify-center">
                    <img 
                      src={selectedPhoto || photos[0].download_url!} 
                      alt="Main damage view" 
                      className="max-w-full max-h-full object-contain cursor-zoom-in transition-all duration-0"
                      onClick={() => setSelectedPhoto(selectedPhoto || photos[0].download_url!)}
                    />
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {photos.map(photo => (
                      <button 
                        key={photo.id}
                        onClick={() => setSelectedPhoto(photo.download_url!)}
                        className={`shrink-0 w-16 h-16 overflow-hidden border transition-none ${selectedPhoto === photo.download_url || (!selectedPhoto && photos[0].id === photo.id) ? 'border-zinc-300 opacity-100' : 'border-zinc-800 opacity-50 hover:opacity-100 hover:border-zinc-600'}`}
                      >
                        <img src={photo.download_url!} alt="Thumbnail" className="w-full h-full object-cover grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all" />
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="h-80 bg-[#09090b] border border-zinc-800 border-dashed flex items-center justify-center text-zinc-600 text-xs uppercase tracking-widest">
                  NO_ASSETS_FOUND
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-none border-zinc-800 bg-[#000000]">
            <CardContent className="p-4">
              <FileUploadDropzone
                claimId={claim.id}
                files={claim.files}
                onUploaded={() => queryClient.invalidateQueries({ queryKey: ["claim", claimId] })}
                onDeleted={() => queryClient.invalidateQueries({ queryKey: ["claim", claimId] })}
              />
            </CardContent>
          </Card>
        </div>

        {/* RIGHT PANEL (45%) */}
        <div className="lg:w-[45%] flex flex-col gap-4 font-mono">
          
          {/* Claim Info Header */}
          <div className="bg-[#000000] border border-zinc-800 p-6 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-zinc-100 font-sans uppercase">{claim.claim_number}</h1>
                <p className="text-zinc-500 text-[10px] mt-1 uppercase tracking-widest">{claim.insured_name} • {claim.vehicle_year || ""} {claim.vehicle_make || ""} {claim.vehicle_model || ""}</p>
              </div>
              <ClaimStatusBadge status={claim.claim_status} />
            </div>
            
            <div className="pt-6 border-t border-zinc-800 flex justify-between items-end">
              <div>
                <p className="text-[10px] font-medium text-zinc-600 uppercase tracking-widest">Calculated_Liability</p>
                <p className="text-3xl font-bold text-zinc-100 tracking-tight font-sans mt-1">{formatCurrency(claim.total_estimated_cost)}</p>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={downloadCsv}
                  className="rounded-sm border-zinc-700 bg-transparent text-zinc-300 hover:bg-zinc-800 hover:text-white transition-none text-xs px-3 h-8 uppercase tracking-widest"
                >
                  <Download className="h-3 w-3 mr-2" />
                  CSV
                </Button>
                <Button 
                  variant="outline" 
                  onClick={downloadPdf}
                  className="rounded-sm border-zinc-700 bg-transparent text-zinc-300 hover:bg-zinc-800 hover:text-white transition-none text-xs px-3 h-8 uppercase tracking-widest"
                >
                  <FileDown className="h-3 w-3 mr-2" />
                  PDF
                </Button>
                <Button 
                  onClick={() => completeMutation.mutate()} 
                  disabled={completeMutation.isPending || claim.claim_status === "complete"}
                  className="rounded-sm bg-zinc-100 text-zinc-900 hover:bg-white transition-none text-xs px-3 h-8 font-bold uppercase tracking-widest disabled:opacity-50"
                >
                  {completeMutation.isPending ? <Loader2 className="h-3 w-3 mr-2 animate-spin" /> : <CheckCircle2 className="h-3 w-3 mr-2" />}
                  {claim.claim_status === "complete" ? "Completed" : "Complete"}
                </Button>
              </div>
            </div>
          </div>

          {/* AI Results Section */}
          <div className="flex items-center gap-2 px-1 border-l-2 border-zinc-700 pl-3">
            <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-100">Valuation Model Output</h2>
          </div>

          {claim.files.some(f => f.processing_status === "failed") && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between">
              <div>
                <p className="font-semibold text-red-800 text-sm">Analysis failed</p>
                <p className="text-sm text-red-600">Some photos could not be processed by the AI.</p>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                className="bg-white text-red-700 hover:bg-red-50 hover:text-red-800 border-red-200"
                onClick={() => submitMutation.mutate()}
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                Retry analysis
              </Button>
            </div>
          )}

          {isProcessing ? (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          ) : claim.damage_assessments.length > 0 ? (
            <div className="space-y-4" id="ai-results-container">
              {claim.damage_assessments.map((assessment) => (
                <AssessmentCard 
                  key={assessment.id} 
                  assessment={assessment} 
                  file={fileById.get(assessment.claim_file_id)} 
                />
              ))}
            </div>
          ) : (
            <div className="bg-[#000000] border border-zinc-800 border-dashed p-8 text-center space-y-2">
              <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest">AWAITING_INPUT</p>
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Upload assets to execute valuation model.</p>
            </div>
          )}
        </div>

      </div>

      {/* Lightbox */}
      {selectedPhoto && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 sm:p-8" onClick={() => setSelectedPhoto(null)}>
          <div className="relative max-w-5xl w-full h-full flex items-center justify-center" onClick={e => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="absolute top-0 right-0 text-white hover:bg-white/10 rounded-full" onClick={() => setSelectedPhoto(null)}>
              <X className="h-6 w-6" />
            </Button>
            <img src={selectedPhoto} alt="Enlarged view" className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" />
          </div>
        </div>
      )}
    </div>
  );
}

function AssessmentCard({ assessment, file }: { assessment: DamageAssessment; file?: ClaimFile }) {
  let severityColor = "bg-red-500/10 text-red-500 border-red-500/30";
  if (assessment.severity_score <= 2) severityColor = "bg-emerald-500/10 text-emerald-500 border-emerald-500/30";
  else if (assessment.severity_score === 3) severityColor = "bg-amber-500/10 text-amber-500 border-amber-500/30";

  const conf = assessment.confidence_score ? Math.round(Number(assessment.confidence_score) * 100) : 0;
  
  return (
    <div className="bg-[#000000] border border-zinc-800 p-4 transition-none flex gap-4 items-start relative overflow-hidden group">
      {/* 80x80 Thumbnail */}
      <div className="w-20 h-20 shrink-0 bg-[#09090b] border border-zinc-800">
        {file?.download_url ? (
          <img src={file.download_url} alt="Damage" className="w-full h-full object-cover filter grayscale opacity-80 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-0" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#09090b]">
            <FileImage className="w-4 h-4 text-zinc-700" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 space-y-3 font-mono">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <div className="text-[10px] text-zinc-600 uppercase tracking-widest">Target Area</div>
            <h3 className="font-bold text-zinc-100 text-sm tracking-tight uppercase">
              {assessment.damaged_area}
            </h3>
          </div>
          <span className={`text-[10px] px-2 py-0.5 font-bold border uppercase tracking-widest ${severityColor}`}>
            SEV_{assessment.severity_score}
          </span>
        </div>

        <div className="space-y-3 py-3 border-y border-zinc-800">
          <div className="flex justify-between items-center text-xs">
            <span className="text-zinc-600 uppercase tracking-widest text-[10px]">Damage_Class</span>
            <span className="font-medium text-zinc-300 uppercase">{assessment.damage_type}</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-zinc-600 uppercase tracking-widest text-[10px]">Confidence</span>
              <span className="text-emerald-500 font-medium text-xs">{(conf / 100).toFixed(4)}</span>
            </div>
            <div className="h-1 bg-[#09090b] border border-zinc-800">
              <div 
                className="h-full bg-emerald-500" 
                style={{ width: `${conf}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-[10px] text-zinc-600 uppercase tracking-widest">Calculated_Liability</div>
          <div className="text-right">
            <span className="text-xl font-bold text-zinc-100 font-sans tracking-tight">{formatCurrency(assessment.estimated_cost)}</span>
          </div>
        </div>
        
        {conf < 80 && (
          <div className="pt-2 flex justify-between items-center mt-2">
            <span className="text-[10px] text-amber-500 font-bold uppercase tracking-widest px-2 py-0.5 border border-amber-500/30 bg-amber-500/10">WARN_LOW_CONF</span>
            <Button variant="outline" size="sm" className="h-6 text-[10px] font-bold rounded-sm border-zinc-700 bg-transparent text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition-none uppercase tracking-widest px-2">
              <RefreshCw className="h-3 w-3 mr-1" /> Recompute
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
