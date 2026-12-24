import { LoadingStatus } from "@/components/ui/page-loader";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-4 px-4 py-8">
      <LoadingStatus />
      <div className="flex flex-col gap-4" aria-hidden="true">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-8 w-2/3 rounded-lg" />
        <Skeleton className="h-4 w-1/2 rounded-full" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    </main>
  );
}
