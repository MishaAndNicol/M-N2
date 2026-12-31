import { Reveal } from "@/components/ui/reveal";
import { WatchRoom } from "@/components/sections/watch-room";

export const metadata = { title: "Watch together - two story" };

const R2 = "https://pub-ec215c62cdcd4adab55bb1f5a972d743.r2.dev/watch";

export default function WatchPage() {
  return (
    <div className="relative pb-10 pt-24">
      {/* Animated room background, by theme */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <video
          className="h-full w-full object-cover dark:hidden"
          src={`${R2}/watch-light.mp4`}
          autoPlay muted loop playsInline
        />
        <video
          className="hidden h-full w-full object-cover dark:block"
          src={`${R2}/watch-dark.mp4`}
          autoPlay muted loop playsInline
        />
        <div className="absolute inset-0 bg-white/35 dark:bg-black/35" />
      </div>
      <div className="container-page">
        <div className="">
          <WatchRoom />
        </div>
      </div>
    </div>
  );
}
