export default function HeaderSection() {
  return (
    <div className="w-full flex justify-between items-center">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">Statistik Mendalam</h1>
        <span className="text-accent-foreground text-sm">
          Lihat perkiraan biaya perjalanan, tingkat kepastiannya, serta faktor yang paling memengaruhi pengeluaran Anda.
        </span>
      </div>
      <span className="rounded-2xl bg-orange-sm text-orange-xl px-4 py-2 text-sm">
        Berdasarkan 5.000 simulasi perjalanan
      </span>
    </div>
  )
}