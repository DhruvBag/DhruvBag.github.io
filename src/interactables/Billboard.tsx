import { useEffect, useState } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, type Texture, TextureLoader, VideoTexture } from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import type { Portfolio, Project } from '../data/schema';
import { assetExists } from '../data/assets';
import { getMissions } from '../data/missions';
import { usePortfolio } from '../store/usePortfolioStore';
import { useCityLayout } from '../world/useCityLayout';
import { BILLBOARD_ELEVATION, BILLBOARD_HEIGHT, BILLBOARD_WIDTH, type Spot } from '../world/layout';
import { setMissionWaypoint } from '../nav/waypoints';
import { CLICK_DRAG_TOLERANCE } from './constants';

type Theme = Portfolio['theme'];

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = `${lines[maxLines - 1]?.replace(/\s+\S*$/, '')}…`;
  }
  return lines;
}

/** Neon poster for projects without media: mission title, name, summary, tech. */
async function posterTexture(project: Project, theme: Theme): Promise<CanvasTexture> {
  const W = 1024;
  const H = 576;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const heading = `"${theme.headingFont}", Impact, sans-serif`;
  const body = `"${theme.bodyFont}", system-ui, sans-serif`;
  try {
    await Promise.race([
      Promise.all([document.fonts.load(`96px ${heading}`), document.fonts.load(`28px ${body}`)]),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
  } catch {
    // Fall back to whatever font is available.
  }
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, theme.background);
    bg.addColorStop(1, '#2a1240');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.85, H * 0.1, 10, W * 0.85, H * 0.1, W * 0.7);
    glow.addColorStop(0, `${theme.primary}aa`);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = theme.secondary;
    ctx.lineWidth = 10;
    ctx.shadowColor = theme.secondary;
    ctx.shadowBlur = 24;
    ctx.strokeRect(22, 22, W - 44, H - 44);
    ctx.shadowBlur = 0;

    ctx.fillStyle = theme.accent;
    ctx.font = `600 26px ${body}`;
    ctx.fillText('NOW SHOWING', 64, 92);

    ctx.fillStyle = '#ffffff';
    ctx.font = `100px ${heading}`;
    ctx.shadowColor = theme.primary;
    ctx.shadowBlur = 30;
    const title = (project.missionTitle ?? project.name).toUpperCase();
    wrapText(ctx, title, W - 128, 2).forEach((l, i) => ctx.fillText(l, 64, 200 + i * 100));
    ctx.shadowBlur = 0;

    const titleLines = wrapText(ctx, title, W - 128, 2).length;
    let y = 200 + titleLines * 100 - 20;
    if (project.missionTitle) {
      ctx.fillStyle = theme.secondary;
      ctx.font = `600 34px ${body}`;
      ctx.fillText(project.name, 64, y);
      y += 52;
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `28px ${body}`;
    wrapText(ctx, project.summary, W - 128, 2).forEach((l) => {
      ctx.fillText(l, 64, y);
      y += 38;
    });
    if (project.tech.length) {
      ctx.fillStyle = theme.accent;
      ctx.font = `600 24px ${body}`;
      ctx.fillText(project.tech.slice(0, 5).join('  ·  '), 64, H - 64);
    }
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** First available media item as a texture (image or looping muted video), else a poster. */
function useBillboardTexture(project: Project, theme: Theme): Texture | null {
  const [texture, setTexture] = useState<Texture | null>(null);

  useEffect(() => {
    let disposed = false;
    let tex: Texture | null = null;
    let video: HTMLVideoElement | null = null;
    const media = project.media.find((m) => assetExists(m.src));
    const done = (t: Texture) => {
      if (disposed) return t.dispose();
      t.colorSpace = SRGBColorSpace;
      tex = t;
      setTexture(t);
    };
    const fallback = () => void posterTexture(project, theme).then(done);

    if (media?.type === 'video') {
      video = document.createElement('video');
      Object.assign(video, {
        src: media.src,
        muted: true,
        loop: true,
        playsInline: true,
        crossOrigin: 'anonymous',
      });
      video.play().then(() => done(new VideoTexture(video as HTMLVideoElement)), fallback);
    } else if (media?.type === 'image') {
      new TextureLoader().load(media.src, done, undefined, fallback);
    } else {
      fallback();
    }
    return () => {
      disposed = true;
      tex?.dispose();
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
    };
  }, [project, theme]);

  return texture;
}

function Billboard({
  project,
  spot,
  onSelect,
}: {
  project: Project;
  spot: Spot;
  onSelect: () => void;
}) {
  const { theme } = usePortfolio();
  const texture = useBillboardTexture(project, theme);
  const top = BILLBOARD_ELEVATION + BILLBOARD_HEIGHT;
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta <= CLICK_DRAG_TOLERANCE) onSelect();
  };

  return (
    <group
      position={[spot.x, 0, spot.z]}
      rotation-y={spot.rotationY}
      name={`billboard-${project.id}`}
    >
      {[-BILLBOARD_WIDTH * 0.32, BILLBOARD_WIDTH * 0.32].map((x) => (
        <mesh key={x} position={[x, BILLBOARD_ELEVATION / 2, -0.3]} castShadow>
          <boxGeometry args={[0.35, BILLBOARD_ELEVATION, 0.35]} />
          <meshStandardMaterial color="#2a2833" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, BILLBOARD_ELEVATION + BILLBOARD_HEIGHT / 2, -0.25]} castShadow>
        <boxGeometry args={[BILLBOARD_WIDTH + 0.4, BILLBOARD_HEIGHT + 0.4, 0.3]} />
        <meshStandardMaterial color="#1b1a22" roughness={0.5} />
      </mesh>
      <mesh
        position={[0, BILLBOARD_ELEVATION + BILLBOARD_HEIGHT / 2, -0.09]}
        onClick={onClick}
        onPointerOver={() => (document.body.style.cursor = 'pointer')}
        onPointerOut={() => (document.body.style.cursor = '')}
      >
        <planeGeometry args={[BILLBOARD_WIDTH, BILLBOARD_HEIGHT]} />
        {texture ? (
          // Keyed so a new material compiles with the map (adding a map later needs a recompile).
          // Colour slightly over 1.0 so the bright parts of the image glow under bloom.
          <meshBasicMaterial
            key={texture.uuid}
            map={texture}
            color={[1.15, 1.15, 1.15]}
            toneMapped={false}
          />
        ) : (
          <meshBasicMaterial color="#14121c" />
        )}
      </mesh>
      <mesh position={[0, top + 0.28, -0.2]}>
        <boxGeometry args={[BILLBOARD_WIDTH + 0.4, 0.12, 0.12]} />
        <meshBasicMaterial color={theme.primary} toneMapped={false} />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        {[-BILLBOARD_WIDTH * 0.32, BILLBOARD_WIDTH * 0.32].map((x) => (
          <CuboidCollider
            key={x}
            args={[0.2, BILLBOARD_ELEVATION / 2, 0.2]}
            position={[x, BILLBOARD_ELEVATION / 2, -0.3]}
          />
        ))}
      </RigidBody>
    </group>
  );
}

/** Projects with `billboard: true` advertised on roadside billboards. Click one to route there. */
export function Billboards() {
  const data = usePortfolio();
  const { billboards } = useCityLayout();
  const missions = getMissions(data);
  const projects = data.projects.filter((p) => p.billboard);
  return (
    <group name="billboards">
      {billboards.map((spot, i) => {
        const project = projects[i];
        if (!project) return null;
        const mission = missions.find((m) => m.id === project.id);
        return (
          <Billboard
            key={project.id}
            project={project}
            spot={spot}
            onSelect={() => mission && setMissionWaypoint(mission)}
          />
        );
      })}
    </group>
  );
}
