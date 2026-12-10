import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <main
      id="conteudo-principal"
      aria-busy="true"
      aria-label="Carregando página"
      className="mx-auto w-full max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-6">
        <div className="atm-fade-in space-y-3">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-9 w-2/3 max-w-md" />
          <Skeleton className="h-4 w-1/2 max-w-lg" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="rounded-lg border border-border bg-card p-5">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="mt-5 h-8 w-1/2" />
            </div>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    </main>
  );
}
