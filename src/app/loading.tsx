export default function Loading() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f5f8f7] px-4">
      <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto h-14 w-14 animate-spin rounded-full border-4 border-gray-200 border-t-[#009270]" />
        <h2 className="mt-5 text-lg font-black text-[#007a5e]">
          ROYAL CRICKET BEDAULI
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          Loading cricket updates...
        </p>
        <div className="mt-6 h-2 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-[#009270]" />
        </div>
      </div>
    </main>
  );
}
