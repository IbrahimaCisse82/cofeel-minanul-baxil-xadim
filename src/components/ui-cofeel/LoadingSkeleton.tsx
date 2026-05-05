import { Skeleton } from "@/components/ui/skeleton";

export function StatsSkeleton() {
  return (
    <div className="sg" role="status" aria-live="polite" aria-label="Chargement des statistiques">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="st" style={{ padding: 14, minHeight: 90 }}>
          <Skeleton className="h-4 w-8 mb-2" />
          <Skeleton className="h-6 w-16 mb-1" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="card cp2" style={{ marginBottom: 10, padding: 14 }}>
      <Skeleton className="h-5 w-3/4 mb-3" />
      <Skeleton className="h-3 w-1/2 mb-4" />
      <Skeleton className="h-6 w-24 mb-2" />
      <Skeleton className="h-2 w-full mb-2" />
      <Skeleton className="h-10 w-full mt-3" />
    </div>
  );
}

export function ContributionCardSkeleton() {
  return (
    <div className="card cp2" style={{ marginBottom: 8, padding: 12 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <Skeleton className="h-10 w-10 rounded-xl" />
        <div style={{ flex: 1 }}>
          <Skeleton className="h-4 w-32 mb-2" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
    </div>
  );
}

export function MemberCardSkeleton() {
  return (
    <div className="card cp2" style={{ marginBottom: 8, padding: "10px 12px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <Skeleton className="h-[38px] w-[38px] rounded-full" />
        <div style={{ flex: 1 }}>
          <Skeleton className="h-4 w-28 mb-2" />
          <Skeleton className="h-3 w-36 mb-1" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function PageSkeleton({ count = 3, type = "event" }: { count?: number; type?: "event" | "contribution" | "member" }) {
  const Card = type === "contribution" ? ContributionCardSkeleton : type === "member" ? MemberCardSkeleton : EventCardSkeleton;
  return (
    <div role="status" aria-live="polite" aria-label="Chargement du contenu">
      {Array.from({ length: count }, (_, i) => (
        <Card key={i} />
      ))}
    </div>
  );
}
