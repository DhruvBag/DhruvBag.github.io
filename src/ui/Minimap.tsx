import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { getMissions } from '../data/missions';
import { usePortfolio } from '../store/usePortfolioStore';
import { playerRuntime, useGameStore } from '../store/useGameStore';
import { gpsRuntime } from '../nav/gpsRuntime';
import { setMissionWaypoint } from '../nav/waypoints';
import { useCityLayout } from '../world/useCityLayout';
import { drawArrow, drawBlip } from './mapDraw';

/** World units from the centre to the edge of the minimap. */
const RANGE = 38;
const FRAME_MS = 33;
const BLIP_HIT_PX = 14;

const pickSize = (touch: boolean) => (touch ? 112 : window.innerWidth < 640 ? 128 : 184);

function useMinimapSize(touch: boolean): number {
  const [size, setSize] = useState(() => pickSize(touch));
  useEffect(() => {
    const onResize = () => setSize(pickSize(touch));
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [touch]);
  return size;
}

/**
 * Circular GTA-style minimap drawn on a 2D canvas from the same layout as the 3D city.
 * Rotates with the camera (or stays north-up), pulses incomplete mission blips, draws the
 * GPS route and pins the waypoint to the rim when it's out of range.
 * Click a blip to set a waypoint; click elsewhere to open the full map.
 */
export function Minimap() {
  const data = usePortfolio();
  const layout = useCityLayout();
  const missions = getMissions(data);
  const touch = useGameStore((s) => s.touch);
  const size = useMinimapSize(touch);
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Screen positions of blips from the last frame, for click hit-testing. */
  const blipHits = useRef<Array<{ x: number; y: number; id: string }>>([]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = size * dpr;
    el.height = size * dpr;
    const nodeById = new Map(layout.nodes.map((n) => [n.id, n]));
    const buildings = Object.values(layout.buildings).flat();

    let raf = 0;
    let last = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < FRAME_MS) return;
      last = now;

      const { settings, completedMissions, waypoint } = useGameStore.getState();
      const R = size / 2;
      const scale = R / RANGE;
      const [px, , pz] = playerRuntime.position;
      const rot = settings.minimapRotate ? playerRuntime.cameraYaw : 0;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      // world (x, z) → minimap pixels, centred on the player, rotated so camera-forward is up.
      const toScreen = (x: number, z: number): [number, number] => {
        const dx = (x - px) * scale;
        const dz = (z - pz) * scale;
        return [R + dx * cos - dz * sin, R + dx * sin + dz * cos];
      };

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(R, R, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#15121f';
      ctx.fillRect(0, 0, size, size);

      // Playable area.
      const h = layout.halfSize;
      const corners = [toScreen(-h, -h), toScreen(h, -h), toScreen(h, h), toScreen(-h, h)];
      ctx.beginPath();
      corners.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = '#2a2337';
      ctx.fill();

      for (const d of data.districts) {
        const [x, y] = toScreen(d.position[0], d.position[2]);
        ctx.beginPath();
        ctx.arc(x, y, d.radius * scale, 0, Math.PI * 2);
        ctx.fillStyle = `${d.themeColor}33`;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = `${d.themeColor}99`;
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(8,6,14,0.55)';
      for (const b of buildings) {
        if (Math.abs(b.x - px) > RANGE * 1.5 || Math.abs(b.z - pz) > RANGE * 1.5) continue;
        const c = Math.cos(b.rotationY);
        const s = Math.sin(b.rotationY);
        const hw = b.width / 2;
        const hd = b.depth / 2;
        ctx.beginPath();
        (
          [
            [-hw, -hd],
            [hw, -hd],
            [hw, hd],
            [-hw, hd],
          ] as const
        ).forEach(([lx, lz], i) => {
          // three.js Y-rotation in the XZ plane
          const [x, y] = toScreen(b.x + lx * c + lz * s, b.z - lx * s + lz * c);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        });
        ctx.closePath();
        ctx.fill();
      }

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#5d5570';
      ctx.lineWidth = layout.roadWidth * scale;
      ctx.beginPath();
      for (const e of layout.edges) {
        const a = nodeById.get(e.a);
        const b = nodeById.get(e.b);
        if (!a || !b) continue;
        const [ax, ay] = toScreen(a.x, a.z);
        const [bx, by] = toScreen(b.x, b.z);
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();

      // GPS route.
      const route = gpsRuntime.route;
      if (waypoint && route.length > 1) {
        ctx.beginPath();
        route.forEach(([x, z], i) => {
          const [sx, sy] = toScreen(x, z);
          if (i) ctx.lineTo(sx, sy);
          else ctx.moveTo(sx, sy);
        });
        ctx.strokeStyle = waypoint.color ?? data.theme.primary;
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // Mission blips.
      const hits: typeof blipHits.current = [];
      const pulse = 1 + Math.sin(now / 260) * 0.14;
      for (const m of missions) {
        const [x, y] = toScreen(m.position[0], m.position[2]);
        if (Math.hypot(x - R, y - R) > R - 6) continue;
        const done = completedMissions.includes(m.id);
        drawBlip(
          ctx,
          x,
          y,
          done ? 6 : 7.5 * pulse,
          m.district.themeColor,
          done ? 'check' : m.district.blipIcon,
          done ? 0.55 : 1,
        );
        hits.push({ x, y, id: m.id });
      }
      blipHits.current = hits;

      // Waypoint, pinned to the rim when out of range.
      if (waypoint) {
        let [x, y] = toScreen(waypoint.x, waypoint.z);
        const dist = Math.hypot(x - R, y - R);
        const max = R - 9;
        if (dist > max) {
          x = R + ((x - R) / dist) * max;
          y = R + ((y - R) / dist) * max;
        }
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = waypoint.color ?? data.theme.primary;
        ctx.fillRect(-5, -5, 10, 10);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fff';
        ctx.strokeRect(-5, -5, 10, 10);
        ctx.restore();
      }

      ctx.restore();

      // North marker on the rim when rotating.
      if (settings.minimapRotate) {
        const nx = R + sin * (R - 10);
        const ny = R - cos * (R - 10);
        ctx.beginPath();
        ctx.arc(nx, ny, 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('N', nx, ny + 0.5);
      }

      drawArrow(ctx, R, R, rot - playerRuntime.yaw, 8);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size, layout, data, missions]);

  const onClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = blipHits.current.find((b) => Math.hypot(b.x - x, b.y - y) < BLIP_HIT_PX);
    const mission = hit && missions.find((m) => m.id === hit.id);
    if (mission) setMissionWaypoint(mission);
    else useGameStore.getState().setOverlay('map');
  };

  return (
    <div
      className={`fixed z-20 rounded-full border-[3px] border-black/70 shadow-[0_0_0_2px_rgba(255,255,255,0.25),0_8px_24px_rgba(0,0,0,0.5)] ${
        touch ? 'top-3 left-3' : 'bottom-4 left-4 sm:bottom-6 sm:left-6'
      }`}
      style={{ width: size + 6, height: size + 6 }}
    >
      <canvas
        ref={canvas}
        onClick={onClick}
        style={{ width: size, height: size }}
        className="cursor-pointer rounded-full"
        role="img"
        aria-label="Minimap. Click a blip to set a waypoint, or click to open the full map (M)."
      />
    </div>
  );
}
