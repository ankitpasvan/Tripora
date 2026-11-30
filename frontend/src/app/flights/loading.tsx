import { Suspense } from "react";
import { FlightCardSkeleton, Skeleton } from "../../components/flights/ui";

export default function FlightsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Skeleton className="h-8 w-64" />
      <div className="mt-6 space-y-4">
        <FlightCardSkeleton />
        <FlightCardSkeleton />
        <FlightCardSkeleton />
      </div>
    </div>
  );
}
