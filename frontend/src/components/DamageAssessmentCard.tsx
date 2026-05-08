import { AlertTriangle, CarFront, FileImage, Wrench } from "lucide-react";

import { FilePreview } from "@/components/FilePreview";
import { SeverityBadge } from "@/components/StatusBadge";
import { Card } from "@/components/ui/card";
import type { ClaimFile, DamageAssessment } from "@/lib/api";
import { cn, formatCurrency, humanize } from "@/lib/utils";

export function DamageAssessmentCard({
  assessment,
  file
}: {
  assessment: DamageAssessment;
  file?: ClaimFile;
}) {
  const conf = assessment.confidence_score ? Math.round(Number(assessment.confidence_score) * 100) : 0;
  let confColor = "text-yellow-600 dark:text-yellow-500";
  if (conf >= 86 && conf <= 95) confColor = "text-emerald-600 dark:text-emerald-500";
  if (conf > 95) confColor = "text-blue-600 dark:text-blue-500";

  return (
    <Card className="overflow-hidden border-slate-200 dark:border-slate-800 shadow-sm">
      <div className="grid sm:grid-cols-[200px_1fr] md:grid-cols-[240px_1fr] h-full">
        <div className="relative border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-col p-4 justify-center items-center">
          {file ? (
            <FilePreview file={file} className="w-full aspect-square overflow-hidden rounded-md border object-cover shadow-sm cursor-pointer hover:opacity-90 transition-opacity" />
          ) : (
            <div className="w-full aspect-square rounded-md bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <FileImage className="h-8 w-8" />
            </div>
          )}
        </div>
        <div className="flex flex-col p-5">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-semibold text-lg flex items-center gap-2">
                <CarFront className="h-5 w-5 text-muted-foreground" />
                {humanize(assessment.damaged_area)}
              </h3>
              <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                <Wrench className="h-4 w-4" />
                {humanize(assessment.damage_type)}
              </div>
            </div>
            <SeverityBadge score={assessment.severity_score} />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4 text-sm bg-slate-50 dark:bg-slate-900/50 p-3 rounded-md border">
            <div>
              <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Confidence</p>
              <p className={cn("font-medium", confColor)}>{conf > 0 ? `${conf}%` : "Not scored"}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Est. Cost</p>
              <p className="font-mono font-medium">{formatCurrency(assessment.estimated_cost)}</p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 flex-1">
            {assessment.damage_description || "No detailed description available for this damage point."}
          </p>

          {conf < 80 && (
            <div className="mt-4 flex items-start gap-2 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 p-3 rounded border border-amber-200 dark:border-amber-900 text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <p>Low confidence AI extraction — please review manually.</p>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
