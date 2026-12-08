import { useEffect, useState } from "react";
import { ArrowLeft, MapPin, Navigation } from "lucide-react";
import parchment from "@/assets/map/map-parchment.webp.asset.json";
import cavernas from "@/assets/map/map-cavernas.webp.asset.json";
import geleiras from "@/assets/map/map-geleiras.webp.asset.json";
import bosque from "@/assets/map/map-bosque.webp.asset.json";
import brejo from "@/assets/map/map-brejo.webp.asset.json";
import cavernasScene from "@/assets/map/scene-cavernas.webp.asset.json";
import geleirasScene from "@/assets/map/scene-geleiras.webp.asset.json";
import bosqueScene from "@/assets/map/scene-bosque.webp.asset.json";
import brejoScene from "@/assets/map/scene-brejo.webp.asset.json";

export type Place = { name: string; x: number; y: number; image: string; scene: string; vivid?: true };

export const PLACES: Place[] = [
  { name: "Cavernas Escaldantes", x: 15, y: 24, image: cavernas.url, scene: cavernasScene.url },
  { name: "Geleiras Flutuantes", x: 70, y: 20, image: geleiras.url, scene: geleirasScene.url },
  { name: "Bosque do Trevo", x: 35, y: 56, image: bosque.url, scene: bosqueScene.url, vivid: true },
  { name: "Brejo do Suspiro", x: 77, y: 71, image: brejo.url, scene: brejoScene.url, vivid: true },
];

export const nearestPlace = (x: number, y: number) =>
  PLACES.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));

// The map is 4:3, so the SVG uses a 100×75 grid: svg y = map y% × 0.75.
const RIVER = "M51 17 C 44 21, 59 25, 54 31 S 45 37, 52 43 S 65 49, 58 56 S 49 64, 54 72.4";
const PEAKS: [number, number, number][] = [[88, 36, 3], [92, 38, 4], [8, 44, 3], [12, 46, 3.5]];
const HILLS: [number, number][] = [[36, 24], [40, 25], [30, 14], [64, 38], [68, 39], [18, 58], [22, 60], [86, 20], [44, 66], [66, 62], [90, 60]];
const TREES: [number, number][] = [[7, 54], [22, 38], [25, 40], [46, 30], [70, 50], [86, 47], [93, 50], [40, 12], [63, 68]];

function Ink() {
  return <svg viewBox="0 0 100 75" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
    <g fill="none" stroke="var(--map-ink)" strokeLinecap="round" strokeLinejoin="round">
      <path d={RIVER} stroke="var(--map-water)" strokeWidth="0.8" strokeLinecap="butt" opacity="0.5" />
      <path d={RIVER} stroke="var(--map-ink)" strokeWidth="0.15" strokeLinecap="butt" opacity="0.5" transform="translate(0.7 0)" />
      {PEAKS.map(([x, y, s], i) => <g key={i} strokeWidth="0.3" opacity="0.85">
        <path d={`M${x - s} ${y} L${x} ${y - s * 1.3} L${x + s} ${y}`} />
        <path d={`M${x} ${y - s * 1.3} L${x + s * 0.25} ${y - s * 0.5} M${x + s * 0.15} ${y - s * 0.9} l${s * 0.3} ${s * 0.6}`} strokeWidth="0.2" />
      </g>)}
      {HILLS.map(([x, y], i) => <path key={i} d={`M${x - 2} ${y} Q ${x} ${y - 2.2} ${x + 2} ${y}`} strokeWidth="0.25" opacity="0.6" />)}
      {TREES.map(([x, y], i) => <g key={i} strokeWidth="0.25" opacity="0.75"><path d={`M${x} ${y - 2.4} L${x - 1} ${y} L${x + 1} ${y} Z`} /><path d={`M${x} ${y} v0.8`} /></g>)}
    </g>
  </svg>;
}

export function CampaignMap({ x, y, canMove, onMove, side }: { x: number; y: number; canMove: boolean; onMove: (p: { x: number; y: number }) => void; side?: React.ReactNode }) {
  const here = nearestPlace(x, y);
  function clickMap(e: React.MouseEvent<HTMLDivElement>) {
    if (!canMove) return;
    const r = e.currentTarget.getBoundingClientRect();
    onMove({ x: Math.round(((e.clientX - r.left) / r.width) * 100), y: Math.round(((e.clientY - r.top) / r.height) * 100) });
  }
  const [open, setOpen] = useState<Place | null>(null);
  // Remember the last opened place so its picture stays while the view zooms back out.
  const [shown, setShown] = useState<Place | null>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  // Fetch the place pictures up front so opening or switching one never waits on a download.
  useEffect(() => { for (const pl of PLACES) { const img = new Image(); img.src = pl.scene; } }, []);
  const view = (pl: Place) => { setShown(pl); setOpen(pl); };
  return <div className="relative aspect-[4/3] w-full select-none overflow-hidden rounded-xl border-2 border-primary/40">
    <div onClick={clickMap} role={canMove ? "button" : "img"} aria-label="Mapa da campanha" aria-hidden={open ? true : undefined}
      className={`map-parchment map-zoom absolute inset-0 ${canMove ? "cursor-crosshair" : ""}`}
      style={{ backgroundImage: `url(${parchment.url})`, transformOrigin: open ? `${open.x}% ${open.y}%` : shown ? `${shown.x}% ${shown.y}%` : "50% 50%", transform: open ? "scale(4)" : "scale(1)" }}>
      <Ink />
      {PLACES.map((pl) => <button key={pl.name} type="button" tabIndex={open ? -1 : 0}
        onClick={(e) => { e.stopPropagation(); view(pl); }}
        className="group absolute flex w-[13%] -translate-x-1/2 -translate-y-1/2 cursor-zoom-in flex-col items-center"
        style={{ left: `${pl.x}%`, top: `${pl.y}%` }} aria-label={`Ver ${pl.name}`}>
        {here.name === pl.name && <span className="map-here absolute left-1/2 top-0 aspect-square w-[150%] -translate-x-1/2 -translate-y-[17%]" aria-hidden />}
        <img src={pl.image} alt="" draggable={false} className={`map-place ${pl.vivid ? "map-place-vivid" : ""} relative aspect-square w-full object-contain transition-transform duration-300 ${here.name === pl.name ? "scale-110" : "group-hover:scale-105"}`} />
        <span className="map-label relative -mt-[6%] whitespace-nowrap font-display text-[clamp(8px,1.15vw,12px)]">{pl.name}</span>
      </button>)}
      <MapPin className="pointer-events-none absolute h-7 w-7 -translate-x-1/2 -translate-y-full fill-[var(--map-pin)] text-[var(--map-ink)] drop-shadow transition-all duration-500" style={{ left: `${x}%`, top: `${y}%` }} />
    </div>
    <div role="dialog" aria-label={shown?.name ?? "Local"} aria-hidden={!open} className={`map-scene absolute inset-0 ${open ? "map-scene-open" : ""}`}>
      {shown && <img src={shown.scene} alt={`Paisagem de ${shown.name}`} draggable={false} className="h-full w-full object-cover" />}
      {shown && <div className="absolute inset-x-0 top-0 flex flex-wrap justify-center gap-2 p-3">
        {PLACES.filter((pl) => pl.name !== shown.name).map((pl) => <button key={pl.name} type="button" tabIndex={open ? 0 : -1} className="map-scene-btn" aria-label={`Ir para ${pl.name}`} onClick={() => view(pl)}>{pl.name}</button>)}
      </div>}
      {shown && side && <aside aria-label="Edição do mestre" className="absolute bottom-16 right-2 top-14 w-[min(56%,300px)] overflow-y-auto rounded-lg shadow-lg">{side}</aside>}
      {shown && <div className="map-scene-bar absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 p-3 sm:p-4">
        <p className="font-display text-lg text-white drop-shadow sm:text-2xl">{shown.name}{here.name === shown.name && <span className="ml-2 align-middle font-sans text-xs font-normal text-white/80">o grupo está aqui</span>}</p>
        <div className="flex flex-wrap gap-2">
          {canMove && here.name !== shown.name && <button type="button" tabIndex={open ? 0 : -1} className="map-scene-btn" onClick={() => onMove({ x: shown.x, y: shown.y })}><Navigation className="h-4 w-4" />Trazer o grupo para cá</button>}
          <button type="button" tabIndex={open ? 0 : -1} className="map-scene-btn" onClick={() => setOpen(null)}><ArrowLeft className="h-4 w-4" />Voltar ao mapa</button>
        </div>
      </div>}
    </div>
  </div>;
}
