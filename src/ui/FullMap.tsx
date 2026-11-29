import { useEffect, useRef, type MouseEvent } from 'react';
import { getMissions, type Mission } from '../data/missions';
import { usePortfolio } from '../store/usePortfolioStore';
import { playerRuntime, useGameStore } from '../store/useGameStore';
import { gpsRuntime } from '../nav/gpsRuntime';
import { fastTravelTo, setDistrictWaypoint, setMissionWaypoint } from '../nav/waypoints';
import { useCityLayout } from '../world/useCityLayout';
import { iconPath } from './icons';
import { Icon } from './Icon';
import { OverlayShell } from './OverlayShell';

const btn =
  'rounded px-2 py-1 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white';

/**
 * Full-screen map (M). SVG in world units (x → x, z → y, north up). Click a district or blip
 * to set a waypoint, click open ground to drop a marker; the legend lists everything with
 * waypoint and fast-travel buttons for keyboard users.
 */
export default function FullMap() {
  const data = usePortfolio();
  const layout = useCityLayout();
  const missions = getMissions(data);
  const close = () => useGameStore.getState().setOverlay('none');
  const waypoint = useGameStore((s) => s.waypoint);
  const setWaypoint = useGameStore((s) => s.setWaypoint);
  const completed = useGameStore((s) => s.completedMissions);
  const svg = useRef<SVGSVGElement>(null);
  const player = useRef<SVGGElement>(null);
  const route = useRef<SVGPolylineElement>(null);

  const h = layout.halfSize;
  const pad = 6;
  const nodeById = new Map(layout.nodes.map((n) => [n.id, n]));

  // Player arrow and GPS route update every frame without React re-renders.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const [x, , z] = playerRuntime.position;
      const deg = (-playerRuntime.yaw * 180) / Math.PI;
      player.current?.setAttribute('transform', `translate(${x} ${z}) rotate(${deg})`);
      route.current?.setAttribute(
        'points',
        gpsRuntime.route.map(([rx, rz]) => `${rx},${rz}`).join(' '),
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onGroundClick = (e: MouseEvent<SVGSVGElement>) => {
    const el = svg.current;
    const ctm = el?.getScreenCTM();
    if (!el || !ctm) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    if (Math.abs(pt.x) > h || Math.abs(pt.y) > h) return;
    setWaypoint({ x: pt.x, z: pt.y, label: 'Marked location' });
  };

  const onBlip = (e: MouseEvent, m: Mission) => {
    e.stopPropagation();
    setMissionWaypoint(m);
  };

  return (
    <OverlayShell title="Map" hotkey="M" onClose={close}>
      <div className="mx-auto flex max-w-6xl flex-col gap-5 lg:flex-row">
        <div className="relative aspect-square w-full max-w-[min(100%,76dvh)] shrink-0 self-center overflow-hidden rounded-xl border border-white/10 bg-[#120f1b] lg:self-start">
          <svg
            ref={svg}
            viewBox={`${-h - pad} ${-h - pad} ${(h + pad) * 2} ${(h + pad) * 2}`}
            className="h-full w-full cursor-crosshair"
            onClick={onGroundClick}
            role="img"
            aria-label="City map. Use the legend to set waypoints with the keyboard."
          >
            <rect x={-h} y={-h} width={h * 2} height={h * 2} fill="#241e31" rx={3} />
            {data.districts.map((d) => (
              <circle
                key={d.id}
                cx={d.position[0]}
                cy={d.position[2]}
                r={d.radius}
                fill={`${d.themeColor}2e`}
                stroke={d.themeColor}
                strokeOpacity={0.7}
                strokeWidth={0.6}
                className="cursor-pointer hover:fill-white/10"
                onClick={(e) => {
                  e.stopPropagation();
                  setDistrictWaypoint(d);
                }}
              />
            ))}
            {Object.values(layout.buildings)
              .flat()
              .map((b, i) => (
                <rect
                  key={i}
                  x={-b.width / 2}
                  y={-b.depth / 2}
                  width={b.width}
                  height={b.depth}
                  transform={`translate(${b.x} ${b.z}) rotate(${(-b.rotationY * 180) / Math.PI})`}
                  fill="rgba(6,4,12,0.55)"
                  pointerEvents="none"
                />
              ))}
            <g
              stroke="#5d5570"
              strokeWidth={layout.roadWidth}
              strokeLinecap="round"
              pointerEvents="none"
            >
              {layout.edges.map((e) => {
                const a = nodeById.get(e.a);
                const b = nodeById.get(e.b);
                return a && b ? (
                  <line key={`${e.a}-${e.b}`} x1={a.x} y1={a.z} x2={b.x} y2={b.z} />
                ) : null;
              })}
            </g>
            {data.districts.map((d) => (
              <text
                key={d.id}
                x={d.position[0]}
                y={d.position[2] - d.radius - 2}
                textAnchor="middle"
                fontSize={5}
                fill={d.themeColor}
                className="font-heading uppercase"
                pointerEvents="none"
                style={{ letterSpacing: '0.04em' }}
              >
                {d.name}
              </text>
            ))}
            <polyline
              ref={route}
              fill="none"
              stroke={waypoint?.color ?? data.theme.primary}
              strokeWidth={2.2}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={waypoint ? 0.95 : 0}
              pointerEvents="none"
            />
            {missions.map((m) => {
              const done = completed.includes(m.id);
              return (
                <g
                  key={m.id}
                  transform={`translate(${m.position[0]} ${m.position[2]})`}
                  className="cursor-pointer"
                  onClick={(e) => onBlip(e, m)}
                  opacity={done ? 0.6 : 1}
                >
                  <title>{`${m.title}${done ? ' (completed)' : ''}`}</title>
                  <circle
                    r={3.2}
                    fill={m.district.themeColor}
                    stroke="#000"
                    strokeOpacity={0.6}
                    strokeWidth={0.5}
                  />
                  <path
                    d={iconPath(done ? 'check' : m.district.blipIcon)}
                    transform="translate(-2.4 -2.4) scale(0.2)"
                    fill="none"
                    stroke="#fff"
                    strokeWidth={2.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}
            {waypoint && (
              <rect
                x={-2.4}
                y={-2.4}
                width={4.8}
                height={4.8}
                transform={`translate(${waypoint.x} ${waypoint.z}) rotate(45)`}
                fill={waypoint.color ?? data.theme.primary}
                stroke="#fff"
                strokeWidth={0.8}
                pointerEvents="none"
              />
            )}
            <g ref={player} pointerEvents="none">
              <path d="M0 -4 L3 3.2 L0 1.6 L-3 3.2 Z" fill="#fff" stroke="#000" strokeWidth={0.6} />
            </g>
          </svg>
        </div>

        <aside className="w-full space-y-4 lg:max-w-sm" aria-label="Map legend">
          {waypoint && (
            <div className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm">
              <span>
                <span className="text-white/50">Waypoint: </span>
                {waypoint.label}
              </span>
              <button
                type="button"
                className={`${btn} bg-white/10 hover:bg-white/20`}
                onClick={() => setWaypoint(null)}
              >
                Clear
              </button>
            </div>
          )}
          {data.districts.map((d) => {
            const inDistrict = missions.filter((m) => m.district.id === d.id);
            return (
              <section key={d.id} className="rounded-lg border border-white/10 bg-white/5 p-3">
                <div className="flex items-center gap-2">
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full"
                    style={{ backgroundColor: d.themeColor }}
                  >
                    <Icon name={d.blipIcon} size={15} className="text-white" />
                  </span>
                  <h3 className="min-w-0 flex-1 truncate font-heading text-xl tracking-wide uppercase">
                    {d.name}
                  </h3>
                  <button
                    type="button"
                    className={`${btn} bg-white/10 hover:bg-white/20`}
                    onClick={() => setDistrictWaypoint(d)}
                    aria-label={`Set waypoint to ${d.name}`}
                  >
                    Waypoint
                  </button>
                  <button
                    type="button"
                    className={`${btn} text-black hover:brightness-110`}
                    style={{ backgroundColor: d.themeColor }}
                    onClick={() => fastTravelTo(d)}
                    aria-label={`Fast travel to ${d.name}`}
                  >
                    Fast travel
                  </button>
                </div>
                {inDistrict.length > 0 && (
                  <ul className="mt-2 space-y-0.5">
                    {inDistrict.map((m) => {
                      const done = completed.includes(m.id);
                      return (
                        <li key={m.id}>
                          <button
                            type="button"
                            onClick={() => setMissionWaypoint(m)}
                            className="flex w-full items-center gap-2 rounded px-1.5 py-1 text-left text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
                          >
                            <Icon
                              name={done ? 'check' : 'map-pin'}
                              size={14}
                              className={done ? 'text-accent' : 'text-white/50'}
                            />
                            <span className={done ? 'text-white/60' : ''}>{m.title}</span>
                            {done && <span className="sr-only">(completed)</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </aside>
      </div>
    </OverlayShell>
  );
}
