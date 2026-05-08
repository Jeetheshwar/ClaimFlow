import { cn } from "@/lib/utils";
import type { DamageAssessment } from "@/lib/api";

const areaCoordinates: Record<string, { x: string; y: string }> = {
  "front_bumper": { x: "50%", y: "5%" },
  "hood": { x: "50%", y: "15%" },
  "windshield": { x: "50%", y: "30%" },
  "roof": { x: "50%", y: "50%" },
  "rear_window": { x: "50%", y: "70%" },
  "trunk": { x: "50%", y: "85%" },
  "rear_bumper": { x: "50%", y: "95%" },
  "driver_front_door": { x: "15%", y: "45%" },
  "driver_rear_door": { x: "15%", y: "60%" },
  "driver_fender": { x: "15%", y: "20%" },
  "driver_quarter_panel": { x: "15%", y: "80%" },
  "passenger_front_door": { x: "85%", y: "45%" },
  "passenger_rear_door": { x: "85%", y: "60%" },
  "passenger_fender": { x: "85%", y: "20%" },
  "passenger_quarter_panel": { x: "85%", y: "80%" },
};

function getCoordinate(area: string) {
  const normalized = area.toLowerCase().replace(/\s+/g, '_');
  for (const key of Object.keys(areaCoordinates)) {
    if (normalized.includes(key)) {
      return areaCoordinates[key];
    }
  }
  // Default fallback
  return null;
}

export function VehicleDamageDiagram({ assessments, className }: { assessments: DamageAssessment[], className?: string }) {
  return (
    <div className={cn("relative w-full max-w-[200px] mx-auto aspect-[1/2]", className)}>
      {/* Basic top-down car silhouette */}
      <svg viewBox="0 0 100 200" className="w-full h-full drop-shadow-md" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="20" y="10" width="60" height="180" rx="15" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="2" />
        {/* Windshield */}
        <path d="M 25 50 L 75 50 L 70 70 L 30 70 Z" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1" />
        {/* Rear window */}
        <path d="M 30 130 L 70 130 L 75 150 L 25 150 Z" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="1" />
        {/* Roof */}
        <rect x="30" y="70" width="40" height="60" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
      </svg>

      {/* Damage Dots */}
      {assessments.map(assessment => {
        const coord = getCoordinate(assessment.damaged_area);
        if (!coord) return null;
        
        let colorClass = "bg-emerald-500";
        if (assessment.severity_score === 3) colorClass = "bg-amber-500";
        if (assessment.severity_score >= 4) colorClass = "bg-red-500";

        return (
          <div 
            key={assessment.id}
            className={cn("absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-white shadow-sm animate-pulse", colorClass)}
            style={{ left: coord.x, top: coord.y }}
            title={`${assessment.damaged_area} (Severity: ${assessment.severity_score})`}
          />
        );
      })}
    </div>
  );
}
