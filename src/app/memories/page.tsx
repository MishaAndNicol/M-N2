import { MemoriesGrid } from "@/components/sections/memories-grid";

export const metadata = { title: "Memories - two story" };

export default function MemoriesPage() {
  return (
    <div className="diary-room min-h-[100dvh] px-3 pb-6 pt-20 md:px-6 md:pb-8 md:pt-24">
      <MemoriesGrid />
    </div>
  );
}
