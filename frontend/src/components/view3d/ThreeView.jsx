import React, { useState, useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { Canvas as ThreeCanvas, useThree } from '@react-three/fiber';
import {
  OrbitControls, PerspectiveCamera, Sky, Text as DreiText,
  ContactShadows, Billboard,
} from '@react-three/drei';
import useCanvasStore from '../../store/canvasStore';
import useUIStore from '../../store/uiStore';
import { X, Sun, Moon, Eye, EyeOff, Building2, RotateCcw, Download, Box, Layers } from 'lucide-react';

const WALL_H   = 9;    // wall height (ft)
const DOOR_H   = 7;    // door opening height (ft)
const WIN_SILL = 3;    // window sill height (ft)
const WIN_HEAD = 7;    // window head height (ft)
const SLAB     = 1.0;  // inter-floor slab thickness (ft)
const SCALE    = 10;   // 10 px = 1 foot
function px2ft(px) { return px / SCALE; }

// ── Floor material palette ──────────────────────────────────────────────────
const FLOOR_MATS = {
  drawing:   { base: '#f2e6cc', tile: '#eee0c4', grout: 'rgba(170,140,90,0.35)', rough: 0.15, metal: 0.08 },
  lobby:     { base: '#ede3d4', tile: '#e8dcc4', grout: 'rgba(160,130,80,0.35)', rough: 0.2,  metal: 0.05 },
  living:    { base: '#c8a870', tile: '#c4a060', grout: 'rgba(100,70,30,0.4)',   rough: 0.3,  metal: 0.02 },
  lounge:    { base: '#c8a870', tile: '#c4a060', grout: 'rgba(100,70,30,0.4)',   rough: 0.3,  metal: 0.02 },
  dining:    { base: '#b8956a', tile: '#b09060', grout: 'rgba(90,60,25,0.4)',    rough: 0.35, metal: 0.02 },
  bedroom:   { base: '#d4c09a', tile: '#d0bc96', grout: 'rgba(130,100,60,0.3)',  rough: 0.45, metal: 0    },
  bathroom:  { base: '#d0e8f4', tile: '#cae4f2', grout: 'rgba(80,130,180,0.4)',  rough: 0.1,  metal: 0.15 },
  kitchen:   { base: '#f0ece0', tile: '#eceadc', grout: 'rgba(150,140,110,0.35)',rough: 0.15, metal: 0.05 },
  store:     { base: '#c8c0a8', tile: '#c4bca4', grout: 'rgba(120,110,85,0.3)',  rough: 0.6,  metal: 0    },
  servant:   { base: '#c0b8a0', tile: '#bcb49c', grout: 'rgba(110,100,75,0.3)',  rough: 0.55, metal: 0    },
  utility:   { base: '#c0b8a0', tile: '#bcb49c', grout: 'rgba(110,100,75,0.3)',  rough: 0.55, metal: 0    },
  corridor:  { base: '#e0d8c4', tile: '#dcd4c0', grout: 'rgba(160,150,120,0.35)',rough: 0.25, metal: 0    },
  stairs:    { base: '#c8c0b0', tile: '#c4bcac', grout: 'rgba(140,130,105,0.35)',rough: 0.5,  metal: 0    },
  prayer:    { base: '#e8dca0', tile: '#e4d89c', grout: 'rgba(160,140,60,0.3)',  rough: 0.3,  metal: 0    },
  study:     { base: '#d0c8b4', tile: '#ccc4b0', grout: 'rgba(130,120,90,0.3)',  rough: 0.45, metal: 0    },
  car_porch: { base: '#b4b0a4', tile: '#b0aca0', grout: 'rgba(130,125,115,0.35)',rough: 0.85, metal: 0    },
  default:   { base: '#d4ccc0', tile: '#d0c8bc', grout: 'rgba(140,130,110,0.3)', rough: 0.4,  metal: 0    },
};

function getFloorMat(room) {
  const t = (room.type || '').toLowerCase();
  const n = (room.name || '').toLowerCase();
  if (FLOOR_MATS[t]) return FLOOR_MATS[t];
  if (n.includes('bed') || n.includes('master')) return FLOOR_MATS.bedroom;
  if (n.includes('bath') || n.includes('toilet')) return FLOOR_MATS.bathroom;
  if (n.includes('kitchen')) return FLOOR_MATS.kitchen;
  if (n.includes('living') || n.includes('lounge') || n.includes('tv') || n.includes('family')) return FLOOR_MATS.living;
  if (n.includes('dining')) return FLOOR_MATS.dining;
  if (n.includes('drawing') || n.includes('reception')) return FLOOR_MATS.drawing;
  if (n.includes('stair') || n.includes('landing')) return FLOOR_MATS.stairs;
  if (n.includes('corridor') || n.includes('passage')) return FLOOR_MATS.corridor;
  if (n.includes('prayer') || n.includes('namaz')) return FLOOR_MATS.prayer;
  if (n.includes('study') || n.includes('office')) return FLOOR_MATS.study;
  if (n.includes('lobby')) return FLOOR_MATS.lobby;
  return FLOOR_MATS.default;
}

// ── Tile texture factory ─────────────────────────────────────────────────────
function useTileTexture(mat, rw, rh) {
  return useMemo(() => {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const ctx = c.getContext('2d');
    ctx.fillStyle = mat.tile;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = mat.grout;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
    ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, s - 2, s - 2);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.max(1, rw / 4), Math.max(1, rh / 4));
    tex.anisotropy = 8;
    return tex;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mat.tile, mat.grout, rw, rh]);
}

// ── Exterior wall plaster/brick texture ─────────────────────────────────────
const EXT_WALL_TEX = (() => {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d8c8a8';
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = '#cdbc98';
  for (let r = 0; r < 6; r++) {
    const off = (r % 2) * 32;
    for (let x = -off; x < s; x += 64) ctx.fillRect(x + 2, r * 22 + 2, 60, 18);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
})();

// ── Opening assignment: match each door/window to its nearest wall ───────────
function assignOpenings(walls, doors, windows) {
  const res = {};
  walls.forEach((w) => { res[w.id] = { doors: [], windows: [] }; });

  const wf = walls.map((w) => {
    const x1 = px2ft(w.x1), z1 = px2ft(w.y1), x2 = px2ft(w.x2), z2 = px2ft(w.y2);
    const dx = x2 - x1, dz = z2 - z1;
    const L = Math.hypot(dx, dz) || 1;
    return { w, x1, z1, L, ux: dx / L, uz: dz / L };
  });

  const place = (px, py, widthPx, extra, key) => {
    const x = px2ft(px), z = px2ft(py), wd = (widthPx || 36) / SCALE;
    let best = null, bestD = 1e9;
    for (const f of wf) {
      if (f.L < 0.1) continue;
      const t = (x - f.x1) * f.ux + (z - f.z1) * f.uz;
      if (t < -0.5 || t > f.L + 0.5) continue;
      const projx = f.x1 + f.ux * t, projz = f.z1 + f.uz * t;
      const d = Math.hypot(x - projx, z - projz);
      if (d < bestD) { bestD = d; best = { f, t }; }
    }
    if (best && bestD < 2.2) {
      const tc = Math.max(wd / 2, Math.min(best.f.L - wd / 2, best.t));
      res[best.f.w.id][key].push({ t: tc, w: wd, ...extra });
    }
  };

  (doors || []).forEach((d) => place(d.x, d.y, d.width_px || 36, {}, 'doors'));
  (windows || []).forEach((w) => place(w.x, w.y, w.width_px || 50,
    { sill: (w.sill_height_inches || 36) / 12, head: WIN_HEAD }, 'windows'));
  return res;
}

// ── Wall with door/window openings ──────────────────────────────────────────
function WallWithOpenings({ wall, openings }) {
  const x1 = px2ft(wall.x1), z1 = px2ft(wall.y1);
  const x2 = px2ft(wall.x2), z2 = px2ft(wall.y2);
  const dx = x2 - x1, dz = z2 - z1;
  const L = Math.hypot(dx, dz);
  const angle = Math.atan2(dz, dx);
  const ux = dx / (L || 1), uz = dz / (L || 1);
  const thick = (wall.thickness_inches || 9) / 12;
  const isExt = wall.type === 'exterior';
  const doors = openings?.doors || [];
  const windows = openings?.windows || [];

  const wallTex = useMemo(() => {
    if (!isExt) return null;
    const t = EXT_WALL_TEX.clone();
    t.repeat.set(Math.max(1, L / 8), 1);
    t.needsUpdate = true;
    return t;
  }, [isExt, L]);

  if (L < 0.05) return null;

  const matProps = {
    color: isExt ? '#d8c8a8' : '#ece2d2',
    map: isExt ? wallTex : null,
    roughness: isExt ? 0.9 : 0.82,
    metalness: 0,
  };

  // Full-height solid intervals = [0,L] minus all openings
  let solids = [[0, L]];
  const cuts = [
    ...doors.map((d) => [d.t - d.w / 2, d.t + d.w / 2]),
    ...windows.map((w) => [w.t - w.w / 2, w.t + w.w / 2]),
  ];
  cuts.forEach(([a, b]) => {
    const next = [];
    for (const [s, e] of solids) {
      if (b <= s || a >= e) { next.push([s, e]); continue; }
      if (a > s) next.push([s, a]);
      if (b < e) next.push([b, e]);
    }
    solids = next.filter(([s, e]) => e - s > 0.05);
  });

  const piece = (tc, len, yC, h, key, mat = matProps) => (
    <mesh key={key}
      position={[x1 + ux * tc, yC, z1 + uz * tc]}
      rotation={[0, -angle, 0]}
      castShadow receiveShadow>
      <boxGeometry args={[len, h, thick]} />
      <meshStandardMaterial {...mat} />
    </mesh>
  );

  return (
    <group>
      {/* Full-height solid wall segments */}
      {solids.map(([s, e], i) => piece((s + e) / 2, e - s, WALL_H / 2, WALL_H, `s${i}`))}

      {/* Door lintels (header above each door) */}
      {doors.map((d, i) => piece(d.t, d.w, DOOR_H + (WALL_H - DOOR_H) / 2, WALL_H - DOOR_H, `dl${i}`))}

      {/* Window sill (below) + head (above) */}
      {windows.map((w, i) => (
        <group key={`w${i}`}>
          {piece(w.t, w.w, w.sill / 2, w.sill, `ws${i}`)}
          {piece(w.t, w.w, (w.head + WALL_H) / 2, WALL_H - w.head, `wh${i}`)}
        </group>
      ))}

      {/* Door leaves (open) */}
      {doors.map((d, i) => {
        const open = 1.25; // ~72°
        const hingeX = x1 + ux * (d.t - d.w / 2);
        const hingeZ = z1 + uz * (d.t - d.w / 2);
        const la = angle + open;
        const lcx = hingeX + Math.cos(la) * (d.w * 0.45);
        const lcz = hingeZ + Math.sin(la) * (d.w * 0.45);
        return (
          <mesh key={`leaf${i}`} position={[lcx, DOOR_H / 2, lcz]} rotation={[0, -la, 0]} castShadow>
            <boxGeometry args={[d.w * 0.9, DOOR_H - 0.15, 0.16]} />
            <meshStandardMaterial color="#7a4a22" roughness={0.6} metalness={0.05} />
          </mesh>
        );
      })}

      {/* Window glass + frame */}
      {windows.map((w, i) => {
        const cx = x1 + ux * w.t, cz = z1 + uz * w.t;
        const yC = (w.sill + w.head) / 2, h = w.head - w.sill;
        return (
          <group key={`g${i}`} position={[cx, yC, cz]} rotation={[0, -angle, 0]}>
            <mesh>
              <boxGeometry args={[w.w, h, 0.06]} />
              <meshStandardMaterial color="#bfe3f5" transparent opacity={0.4} roughness={0.05} metalness={0.3} />
            </mesh>
            {/* frame */}
            <mesh position={[0, h / 2, 0]}><boxGeometry args={[w.w + 0.1, 0.12, thick + 0.04]} /><meshStandardMaterial color="#3a3a3a" /></mesh>
            <mesh position={[0, -h / 2, 0]}><boxGeometry args={[w.w + 0.1, 0.12, thick + 0.04]} /><meshStandardMaterial color="#3a3a3a" /></mesh>
            <mesh position={[0, 0, 0]}><boxGeometry args={[0.08, h, thick + 0.04]} /><meshStandardMaterial color="#3a3a3a" /></mesh>
          </group>
        );
      })}
    </group>
  );
}

// ── Room Floor (tiled) ───────────────────────────────────────────────────────
function RoomFloor3D({ room }) {
  const type = (room.type || '').toLowerCase();
  const rx = px2ft(room.x), rz = px2ft(room.y);
  const rw = px2ft(room.width), rh = px2ft(room.height);
  const cx = rx + rw / 2, cz = rz + rh / 2;
  const mat = getFloorMat(room);
  const tileTex = useTileTexture(mat, rw, rh);

  // Garden / lawn → grass, no tile grid
  if (type === 'garden') {
    return (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.02, cz]} receiveShadow>
        <planeGeometry args={[rw, rh]} />
        <meshStandardMaterial color="#4a8c2a" roughness={0.95} />
      </mesh>
    );
  }

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.02, cz]} receiveShadow>
        <planeGeometry args={[rw - 0.1, rh - 0.1]} />
        <meshStandardMaterial map={tileTex} roughness={mat.rough} metalness={mat.metal} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.008, cz]} receiveShadow>
        <planeGeometry args={[rw, rh]} />
        <meshStandardMaterial color="#9a8c7a" roughness={0.9} />
      </mesh>
    </group>
  );
}

// ── Structures for open areas: car porch roof+columns, balcony railing, plants ─
function RoomStructure3D({ room }) {
  const type = (room.type || '').toLowerCase();
  const rx = px2ft(room.x), rz = px2ft(room.y);
  const rw = px2ft(room.width), rh = px2ft(room.height);

  if (type === 'car_porch') {
    const cols = [
      [rx + 0.4, rz + 0.4], [rx + rw - 0.4, rz + 0.4],
      [rx + 0.4, rz + rh - 0.4], [rx + rw - 0.4, rz + rh - 0.4],
    ];
    return (
      <group>
        {cols.map(([cxp, czp], i) => (
          <mesh key={i} position={[cxp, WALL_H / 2, czp]} castShadow>
            <boxGeometry args={[0.5, WALL_H, 0.5]} /><meshStandardMaterial color="#cbbfa6" roughness={0.85} />
          </mesh>
        ))}
        {/* Porch roof slab */}
        <mesh position={[rx + rw / 2, WALL_H + 0.2, rz + rh / 2]} castShadow receiveShadow>
          <boxGeometry args={[rw + 0.6, 0.4, rh + 0.6]} /><meshStandardMaterial color="#b3a88e" roughness={0.8} />
        </mesh>
        {/* Parked car (simple) */}
        <group position={[rx + rw / 2, 0, rz + rh / 2]}>
          <mesh position={[0, 0.7, 0]} castShadow><boxGeometry args={[Math.min(rw * 0.5, 6), 1, Math.min(rh * 0.45, 2.6)]} /><meshStandardMaterial color="#7c2d3a" roughness={0.4} metalness={0.4} /></mesh>
          <mesh position={[0, 1.4, -0.1]} castShadow><boxGeometry args={[Math.min(rw * 0.32, 3.6), 0.9, Math.min(rh * 0.4, 2.3)]} /><meshStandardMaterial color="#9a3a48" roughness={0.3} metalness={0.5} /></mesh>
        </group>
      </group>
    );
  }

  if (type === 'balcony') {
    const RH = 1.1, RT = 0.12;
    const rails = [
      { p: [rx + rw / 2, RH / 2, rz + RT / 2], s: [rw, RH, RT] },          // front
      { p: [rx + RT / 2, RH / 2, rz + rh / 2], s: [RT, RH, rh] },          // left
      { p: [rx + rw - RT / 2, RH / 2, rz + rh / 2], s: [RT, RH, rh] },     // right
    ];
    return (
      <group>
        {rails.map((r, i) => (
          <mesh key={i} position={r.p} castShadow><boxGeometry args={r.s} /><meshStandardMaterial color="#d8d0c0" roughness={0.7} /></mesh>
        ))}
        {/* top handrail */}
        <mesh position={[rx + rw / 2, RH, rz + RT / 2]}><boxGeometry args={[rw + 0.1, 0.12, 0.2]} /><meshStandardMaterial color="#8a6a45" roughness={0.6} /></mesh>
      </group>
    );
  }

  if (type === 'garden') {
    // a few bushes / a small tree
    return (
      <group>
        <mesh position={[rx + rw * 0.35, 0.6, rz + rh * 0.4]} castShadow><sphereGeometry args={[0.8, 10, 8]} /><meshStandardMaterial color="#2e7d1e" roughness={0.9} /></mesh>
        <mesh position={[rx + rw * 0.7, 0.5, rz + rh * 0.65]} castShadow><sphereGeometry args={[0.6, 10, 8]} /><meshStandardMaterial color="#357a22" roughness={0.9} /></mesh>
        <mesh position={[rx + rw * 0.55, 0.45, rz + rh * 0.3]} castShadow><sphereGeometry args={[0.5, 10, 8]} /><meshStandardMaterial color="#3f8a2a" roughness={0.9} /></mesh>
      </group>
    );
  }

  return null;
}

// ── Staircase 3D ─────────────────────────────────────────────────────────────
function Stairs3D({ room }) {
  const rx = px2ft(room.x), rz = px2ft(room.y);
  const rw = px2ft(room.width), rh = px2ft(room.height);
  const totalRise = WALL_H + SLAB;
  const steps = Math.max(12, Math.floor(totalRise * 1.6));
  const stepH = totalRise / steps;
  const stepD = rh / steps;
  return (
    <group>
      {Array.from({ length: steps }, (_, i) => (
        <mesh key={i}
          position={[rx + rw / 2, i * stepH + stepH * 0.5, rz + (i + 0.5) * stepD]}
          castShadow receiveShadow>
          <boxGeometry args={[rw - 0.3, stepH, stepD]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#ccb99a' : '#b8a584'} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[rx + 0.2, totalRise * 0.5, rz + rh / 2]} castShadow>
        <boxGeometry args={[0.12, totalRise * 0.55, rh - 0.3]} />
        <meshStandardMaterial color="#6b4a28" roughness={0.6} />
      </mesh>
    </group>
  );
}

// ── Room label (Billboard) ───────────────────────────────────────────────────
function RoomLabel({ room }) {
  const cx = px2ft(room.x) + px2ft(room.width) / 2;
  const cz = px2ft(room.y) + px2ft(room.height) / 2;
  const rw = px2ft(room.width), rh = px2ft(room.height);
  const fs = Math.max(0.32, Math.min(0.7, rw * 0.07));
  const area = room.area_sqft || Math.round((room.width / SCALE) * (room.height / SCALE));
  return (
    <Billboard position={[cx, 3, cz]} follow lockX={false} lockY lockZ={false}>
      <DreiText fontSize={fs} color="#0f172a" anchorX="center" anchorY="middle"
        outlineWidth={0.05} outlineColor="#ffffff" maxWidth={rw - 0.3}>{room.name}</DreiText>
      <DreiText position={[0, -fs * 1.3, 0]} fontSize={fs * 0.65} color="#334155" anchorX="center" anchorY="middle"
        outlineWidth={0.03} outlineColor="#ffffff" maxWidth={rw - 0.3}>
        {`${Math.round(rw)}' × ${Math.round(rh)}' • ${area} sqft`}
      </DreiText>
    </Billboard>
  );
}

// ── Furniture ────────────────────────────────────────────────────────────────
function Furniture3D({ room }) {
  const rx = px2ft(room.x), rz = px2ft(room.y);
  const rw = px2ft(room.width), rh = px2ft(room.height);
  const name = (room.name || '').toLowerCase();
  const type = (room.type || '').toLowerCase();

  const isBed = type === 'bedroom' || name.includes('bedroom') || name.includes('master') || name.includes('guest');
  const isLiving = type === 'living' || type === 'drawing' || type === 'lounge' || name.includes('living') || name.includes('lounge') || name.includes('drawing') || name.includes('tv') || name.includes('family') || name.includes('sitting');
  const isDining = type === 'dining' || name.includes('dining');
  const isKitchen = type === 'kitchen' || name.includes('kitchen');
  const isBath = type === 'bathroom' || name.includes('bathroom') || name.includes('bath') || name.includes('toilet');
  const isStairs = type === 'stairs' || name.includes('stair') || name.includes('landing');
  const isStudy = type === 'study' || name.includes('study') || name.includes('office') || name.includes('library');
  const isPrayer = type === 'prayer' || name.includes('prayer') || name.includes('namaz');

  if (isStairs) return <Stairs3D room={room} />;

  if (isBed) {
    const bw = Math.min(rw * 0.6, 5.5), bl = Math.min(rh * 0.55, 7.5);
    const bx = rx + rw * 0.5, bz = rz + rh * 0.65;
    return (
      <group>
        <mesh position={[bx, 0.27, bz]} castShadow><boxGeometry args={[bw + 0.2, 0.35, bl + 0.3]} /><meshStandardMaterial color="#5c3d1e" roughness={0.8} /></mesh>
        <mesh position={[bx, 0.62, bz + 0.1]} castShadow><boxGeometry args={[bw, 0.3, bl - 0.5]} /><meshStandardMaterial color="#f8f4ef" roughness={0.95} /></mesh>
        <mesh position={[bx, 1.42, bz - bl / 2 + 0.2]} castShadow><boxGeometry args={[bw + 0.1, 2, 0.25]} /><meshStandardMaterial color="#4a2e12" roughness={0.7} /></mesh>
        {[-bw * 0.22, bw * 0.22].map((ox, i) => (
          <mesh key={i} position={[bx + ox, 0.84, bz - bl / 2 + 1.2]} castShadow><boxGeometry args={[bw * 0.38, 0.2, 0.7]} /><meshStandardMaterial color="#e8e4da" roughness={1} /></mesh>
        ))}
        <mesh position={[bx, 0.74, bz + 0.5]} castShadow><boxGeometry args={[bw * 0.9, 0.12, bl * 0.55]} /><meshStandardMaterial color="#7a8dbc" roughness={0.95} /></mesh>
        {[-bw / 2 - 0.5, bw / 2 + 0.5].map((ox, i) => (
          <mesh key={i} position={[bx + ox, 0.57, bz - bl / 2 + 1]} castShadow><boxGeometry args={[0.5, 0.6, 0.5]} /><meshStandardMaterial color="#6b4226" roughness={0.7} /></mesh>
        ))}
      </group>
    );
  }

  if (isLiving) {
    const sw = Math.min(rw * 0.7, 9), sx = rx + rw * 0.5, sz = rz + rh * 0.62;
    return (
      <group>
        <mesh position={[sx, 0.47, sz]} castShadow><boxGeometry args={[sw, 0.55, 2.8]} /><meshStandardMaterial color="#4a5568" roughness={0.9} /></mesh>
        <mesh position={[sx, 1.07, sz + 1.3]} castShadow><boxGeometry args={[sw, 0.9, 0.35]} /><meshStandardMaterial color="#4a5568" roughness={0.9} /></mesh>
        {[-sw / 2 + 0.2, sw / 2 - 0.2].map((ox, i) => (
          <mesh key={i} position={[sx + ox, 0.77, sz]} castShadow><boxGeometry args={[0.3, 0.6, 2.8]} /><meshStandardMaterial color="#374151" roughness={0.9} /></mesh>
        ))}
        {rw > 8 && <mesh position={[sx - sw / 2 + 1.5, 0.47, sz - 2.1]} castShadow><boxGeometry args={[3, 0.55, 2.5]} /><meshStandardMaterial color="#4a5568" roughness={0.9} /></mesh>}
        <mesh position={[sx, 0.3, sz - 2.1]} castShadow><boxGeometry args={[3, 0.08, 1.5]} /><meshStandardMaterial color="#92400e" roughness={0.5} metalness={0.1} /></mesh>
        <mesh position={[sx, 0.4, rz + 0.55]} castShadow><boxGeometry args={[Math.min(sw * 0.7, 5), 0.48, 0.5]} /><meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.3} /></mesh>
        <mesh position={[sx, 1.82, rz + 0.48]} castShadow><boxGeometry args={[Math.min(sw * 0.65, 4.5), 2.2, 0.08]} /><meshStandardMaterial color="#0f172a" roughness={0.1} metalness={0.5} /></mesh>
      </group>
    );
  }

  if (isDining) {
    const tw = Math.min(rw * 0.65, 5), th = Math.min(rh * 0.65, 3.5);
    const tx = rx + rw / 2, tz = rz + rh / 2;
    return (
      <group>
        <mesh position={[tx, 0.8, tz]} castShadow><boxGeometry args={[tw, 0.08, th]} /><meshStandardMaterial color="#7c3aed" roughness={0.4} metalness={0.1} /></mesh>
        {[[-tw / 2 + 0.2, -th / 2 + 0.2], [tw / 2 - 0.2, -th / 2 + 0.2], [-tw / 2 + 0.2, th / 2 - 0.2], [tw / 2 - 0.2, th / 2 - 0.2]].map(([lx, lz], i) => (
          <mesh key={i} position={[tx + lx, 0.4, tz + lz]}><cylinderGeometry args={[0.07, 0.07, 0.78, 8]} /><meshStandardMaterial color="#6d28d9" roughness={0.6} /></mesh>
        ))}
        {[-th / 2 - 0.6, th / 2 + 0.6].map((zo, i) => (
          Array.from({ length: Math.max(2, Math.floor(tw / 1.4)) }, (_, j) => (
            <mesh key={`c-${i}-${j}`} position={[tx - tw / 2 + 0.7 + j * 1.4, 0.47, tz + zo]} castShadow><boxGeometry args={[0.48, 0.08, 0.48]} /><meshStandardMaterial color="#c4b5fd" roughness={0.8} /></mesh>
          ))
        ))}
      </group>
    );
  }

  if (isKitchen) {
    const kx = rx + 0.65, kz = rz + rh / 2;
    return (
      <group>
        <mesh position={[kx, 0.9, kz]} castShadow><boxGeometry args={[0.65, 0.9, rh - 0.6]} /><meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.2} /></mesh>
        <mesh position={[kx, 1.35, kz]} castShadow><boxGeometry args={[0.7, 0.05, rh - 0.5]} /><meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.5} /></mesh>
        <mesh position={[kx, 2.4, kz]} castShadow><boxGeometry args={[0.5, 0.7, rh - 0.8]} /><meshStandardMaterial color="#cbd5e1" roughness={0.5} metalness={0.1} /></mesh>
        <mesh position={[kx, 1.4, rz + 1.5]} castShadow><boxGeometry args={[0.65, 0.05, 0.7]} /><meshStandardMaterial color="#374151" roughness={0.3} metalness={0.6} /></mesh>
        {rw > 8 && <mesh position={[rx + rw - 0.7, 0.95, rz + 0.8]} castShadow><boxGeometry args={[0.8, 1.9, 0.7]} /><meshStandardMaterial color="#e2e8f0" roughness={0.3} metalness={0.3} /></mesh>}
      </group>
    );
  }

  if (isBath) {
    const bx = rx + 0.35;
    return (
      <group>
        <mesh position={[bx, 0.4, rz + 0.45]} castShadow><boxGeometry args={[0.45, 0.38, 0.7]} /><meshStandardMaterial color="#f8f8f0" roughness={0.3} metalness={0.1} /></mesh>
        <mesh position={[bx, 0.72, rz + 0.25]} castShadow><boxGeometry args={[0.38, 0.32, 0.2]} /><meshStandardMaterial color="#f8f8f0" roughness={0.3} metalness={0.1} /></mesh>
        {rh > 4.5 && <mesh position={[bx, 0.9, rz + 1.5]} castShadow><cylinderGeometry args={[0.25, 0.28, 0.15, 16]} /><meshStandardMaterial color="#f0f4f8" roughness={0.3} metalness={0.2} /></mesh>}
        {rh > 6 && <mesh position={[bx, 1.2, rz + rh - 1]} castShadow><cylinderGeometry args={[0.02, 0.02, 1.5, 8]} /><meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.1} /></mesh>}
      </group>
    );
  }

  if (isStudy) {
    const dx = rx + rw * 0.5, dz = rz + 0.7;
    return (
      <group>
        <mesh position={[dx, 0.77, dz]} castShadow><boxGeometry args={[Math.min(rw * 0.7, 4), 0.08, 1.5]} /><meshStandardMaterial color="#78350f" roughness={0.5} metalness={0.1} /></mesh>
        {[[-0.3, -0.5], [0.3, 0.5]].map(([lx, lz], i) => (
          <mesh key={i} position={[dx + lx, 0.39, dz + lz]}><cylinderGeometry args={[0.05, 0.05, 0.78, 6]} /><meshStandardMaterial color="#92400e" roughness={0.7} /></mesh>
        ))}
        <mesh position={[dx, 1.22, dz + 0.5]} castShadow><boxGeometry args={[Math.min(rw * 0.55, 3), 0.7, 0.2]} /><meshStandardMaterial color="#1e293b" roughness={0.3} metalness={0.4} /></mesh>
      </group>
    );
  }

  if (isPrayer) {
    const mx = rx + rw * 0.5, mz = rz + rh * 0.55;
    return (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[mx, 0.03, mz]} receiveShadow>
        <planeGeometry args={[Math.min(rw * 0.65, 4), Math.min(rh * 0.7, 5)]} />
        <meshStandardMaterial color="#4a7c3f" roughness={0.9} transparent opacity={0.9} />
      </mesh>
    );
  }

  return null;
}

// ── One Floor (rooms + walls + openings + furniture + labels) ────────────────
function Floor3D({ floor, baseY, offsetX = 0, showFurniture, showLabels, plot, floorLabel }) {
  const { rooms = [], walls = [], doors = [], windows = [] } = floor;
  const openings = useMemo(() => assignOpenings(walls, doors, windows), [walls, doors, windows]);
  const pw = px2ft(plot?.width_px || 250), ph = px2ft(plot?.length_px || 450);
  return (
    <group position={[offsetX, baseY, 0]}>
      {/* Floor slab base (so a spread floor has its own footing) */}
      {offsetX !== 0 && (
        <mesh position={[pw / 2, -SLAB / 2, ph / 2]} receiveShadow>
          <boxGeometry args={[pw + 1, SLAB, ph + 1]} /><meshStandardMaterial color="#cabfa8" roughness={0.85} />
        </mesh>
      )}
      {floorLabel && (
        <DreiText position={[pw / 2, WALL_H + 2.5, -2]} fontSize={2.2} color="#f1f5f9"
          anchorX="center" anchorY="middle" outlineWidth={0.12} outlineColor="#0f172a">
          {floorLabel}
        </DreiText>
      )}
      {rooms.map((r) => <RoomFloor3D key={r.id} room={r} />)}
      {rooms.map((r) => <RoomStructure3D key={`st-${r.id}`} room={r} />)}
      {walls.map((w) => <WallWithOpenings key={w.id} wall={w} openings={openings[w.id]} />)}
      {showFurniture && rooms.map((r) => <Furniture3D key={`f-${r.id}`} room={r} />)}
      {showLabels && rooms.map((r) => <RoomLabel key={`l-${r.id}`} room={r} />)}
    </group>
  );
}

// ── Flat roof + parapet ──────────────────────────────────────────────────────
function Roof3D({ plot, baseY, offsetX = 0 }) {
  if (!plot) return null;
  const pw = px2ft(plot.width_px), ph = px2ft(plot.length_px);
  const pH = 1.2;
  return (
    <group position={[offsetX, baseY, 0]}>
      <mesh position={[pw / 2, WALL_H + 0.18, ph / 2]} castShadow receiveShadow>
        <boxGeometry args={[pw + 0.6, 0.35, ph + 0.6]} /><meshStandardMaterial color="#a8a09a" roughness={0.75} />
      </mesh>
      {[
        { p: [pw / 2, WALL_H + pH / 2 + 0.35, -0.15], s: [pw + 0.5, pH, 0.3] },
        { p: [pw / 2, WALL_H + pH / 2 + 0.35, ph + 0.15], s: [pw + 0.5, pH, 0.3] },
        { p: [-0.15, WALL_H + pH / 2 + 0.35, ph / 2], s: [0.3, pH, ph] },
        { p: [pw + 0.15, WALL_H + pH / 2 + 0.35, ph / 2], s: [0.3, pH, ph] },
      ].map((d, i) => (
        <mesh key={i} position={d.p} castShadow><boxGeometry args={d.s} /><meshStandardMaterial color="#c0b8aa" roughness={0.8} /></mesh>
      ))}
    </group>
  );
}

// ── Inter-floor slab ─────────────────────────────────────────────────────────
function Slab({ plot, y }) {
  if (!plot) return null;
  const pw = px2ft(plot.width_px), ph = px2ft(plot.length_px);
  return (
    <mesh position={[pw / 2, y, ph / 2]} castShadow receiveShadow>
      <boxGeometry args={[pw + 0.4, SLAB, ph + 0.4]} />
      <meshStandardMaterial color="#cabfa8" roughness={0.85} />
    </mesh>
  );
}

// ── Compound / boundary wall ─────────────────────────────────────────────────
function CompoundWall({ pw, ph }) {
  const CH = 5.5, CT = 0.7, CC = '#9a8870';
  const GW = pw * 0.22, GCX = pw * 0.5;
  const segs = [
    { p: [(GCX - GW / 2) / 2, CH / 2, -CT / 2], s: [GCX - GW / 2, CH, CT] },
    { p: [GCX + GW / 2 + (pw - GCX - GW / 2) / 2, CH / 2, -CT / 2], s: [pw - GCX - GW / 2, CH, CT] },
    { p: [-CT / 2, CH / 2, ph / 2], s: [CT, CH, ph + CT * 2] },
    { p: [pw + CT / 2, CH / 2, ph / 2], s: [CT, CH, ph + CT * 2] },
    { p: [pw / 2, CH / 2, ph + CT / 2], s: [pw + CT * 2, CH, CT] },
  ];
  return (
    <group>
      {segs.map((s, i) => (
        <mesh key={i} position={s.p} castShadow receiveShadow><boxGeometry args={s.s} /><meshStandardMaterial color={CC} roughness={0.92} /></mesh>
      ))}
      {[GCX - GW / 2 - 0.35, GCX + GW / 2 + 0.35].map((gx, i) => (
        <mesh key={`gp-${i}`} position={[gx, CH * 0.85, -CT / 2]} castShadow><boxGeometry args={[0.7, CH * 1.7, 0.7]} /><meshStandardMaterial color="#7a6854" roughness={0.8} /></mesh>
      ))}
      <mesh position={[GCX, CH + 0.4, -CT / 2]} castShadow><boxGeometry args={[GW + 1.4, 0.4, 0.5]} /><meshStandardMaterial color="#7a6854" roughness={0.8} /></mesh>
    </group>
  );
}

// ── Driveway + road ──────────────────────────────────────────────────────────
function Driveway({ pw, ph }) {
  const GW = pw * 0.22, GCX = pw * 0.5, driveL = ph * 0.12;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[GCX, 0.006, driveL / 2]} receiveShadow>
        <planeGeometry args={[GW, driveL]} /><meshStandardMaterial color="#a0a090" roughness={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[pw / 2, -0.04, -8]} receiveShadow>
        <planeGeometry args={[pw + 40, 16]} /><meshStandardMaterial color="#606058" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[pw / 2, -0.038, -8]}>
        <planeGeometry args={[pw + 40, 0.3]} /><meshStandardMaterial color="#e0c840" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[pw / 2, -0.02, -1.5]} receiveShadow>
        <planeGeometry args={[pw + 40, 3]} /><meshStandardMaterial color="#c0c0b0" roughness={0.88} />
      </mesh>
    </group>
  );
}

// ── Tree ─────────────────────────────────────────────────────────────────────
function Tree({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 2.5, 0]} castShadow><cylinderGeometry args={[0.2, 0.32, 5, 8]} /><meshStandardMaterial color="#4a3020" roughness={0.95} /></mesh>
      {[[5.5, 2.4, '#1a5c00'], [7.5, 1.8, '#1e7000'], [9.0, 1.4, '#259000']].map(([y, r, col], i) => (
        <mesh key={i} position={[0, y, 0]} castShadow><coneGeometry args={[r, 3.2, 9]} /><meshStandardMaterial color={col} roughness={0.85} /></mesh>
      ))}
    </group>
  );
}

// ── Compass ──────────────────────────────────────────────────────────────────
function Compass({ pw, ph }) {
  return (
    <group position={[pw + 3, 0.05, ph + 3]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1, 32]} /><meshStandardMaterial color="#1e293b" /></mesh>
      {[['N', [0, 0.1, -1.3], 'red'], ['S', [0, 0.1, 1.3], '#94a3b8'], ['E', [1.3, 0.1, 0], '#94a3b8'], ['W', [-1.3, 0.1, 0], '#94a3b8']].map(([l, p, c]) => (
        <DreiText key={l} position={p} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.55} color={c} anchorX="center">{l}</DreiText>
      ))}
    </group>
  );
}

// ── Scene accessor for GLTF export ──────────────────────────────────────────
function SceneAccessor({ sceneRef }) {
  const { scene } = useThree();
  useEffect(() => { sceneRef.current = scene; }, [scene, sceneRef]);
  return null;
}

// ── Main Component ───────────────────────────────────────────────────────────
export default function ThreeView() {
  const { show3DView, setPanel } = useUIStore();
  const { walls, rooms, doors, windows, plot, allFloors, currentFloorIndex } = useCanvasStore();
  const [dayMode, setDayMode] = useState(true);
  const [showFurniture, setShowFurniture] = useState(true);
  const [showRoof, setShowRoof] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [showCompound, setShowCompound] = useState(true);
  const [spreadFloors, setSpreadFloors] = useState(false);
  const [exportingGltf, setExportingGltf] = useState(false);

  const canvasRef = useRef(null);
  const threeSceneRef = useRef(null);

  const handle3DExport = () => {
    const canvas = canvasRef.current?.querySelector('canvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = '3d-view.png';
    a.click();
  };

  const handleExportGLTF = async () => {
    const scene = threeSceneRef.current;
    if (!scene) return;
    setExportingGltf(true);

    // Temporarily strip canvas/texture maps — they bloat & stall GLB serialization.
    // Geometry + colors are what matter for Blender; re-texture there.
    const stripped = [];
    scene.traverse((obj) => {
      const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
      mats.forEach((m) => {
        if (m && m.map) { stripped.push([m, m.map]); m.map = null; m.needsUpdate = true; }
      });
    });
    const restore = () => stripped.forEach(([m, map]) => { m.map = map; m.needsUpdate = true; });

    try {
      const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
      const exporter = new GLTFExporter();
      exporter.parse(scene, (result) => {
        const isBuf = result instanceof ArrayBuffer;
        const blob = new Blob([isBuf ? result : JSON.stringify(result)], {
          type: isBuf ? 'application/octet-stream' : 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `house-3d-model.${isBuf ? 'glb' : 'gltf'}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        restore();
        setExportingGltf(false);
      }, (e) => { console.error('GLTF:', e); restore(); setExportingGltf(false); },
        { binary: true, onlyVisible: true, embedImages: false });
    } catch (e) {
      console.error('GLTF error:', e);
      restore();
      setExportingGltf(false);
    }
  };

  if (!show3DView) return null;

  const plotW = px2ft(plot?.width_px || 250);
  const plotL = px2ft(plot?.length_px || 450);
  const diag = Math.max(plotW, plotL);

  // Build floor list — active floor uses live working state (edits show instantly)
  const floorsData = (allFloors && allFloors.length > 0)
    ? allFloors.map((fl, i) => (i === currentFloorIndex ? { ...fl, rooms, walls, doors, windows } : fl))
    : [{ rooms, walls, doors, windows }];
  const nFloors = floorsData.length;
  const storeyH = WALL_H + SLAB;
  const totalH = nFloors * storeyH;

  // Stacked (realistic building) vs spread (floors side by side)
  const spread = spreadFloors && nFloors > 1;
  const GAP = 16;
  const offsetX = (i) => (spread ? i * (plotW + GAP) : 0);
  const baseY   = (i) => (spread ? 0 : i * storeyH);
  const sceneW  = spread ? nFloors * plotW + (nFloors - 1) * GAP : plotW;

  // Camera frames whole scene
  const camX = sceneW * 0.5;
  const camY = (spread ? Math.max(sceneW, plotL) : diag) * 0.9 + (spread ? WALL_H * 1.5 : totalH);
  const camZ = plotL * 1.5;

  const btn = (active) =>
    `flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
      active ? 'border-blue-500/60 text-blue-300 bg-blue-500/15'
             : 'border-white/10 text-slate-400 hover:border-white/20 hover:text-white'}`;

  const trees = [
    [-5, plotL * 0.25], [-5, plotL * 0.7], [plotW + 5, plotL * 0.3], [plotW + 5, plotL * 0.65],
    [plotW * 0.2, plotL + 5], [plotW * 0.75, plotL + 5], [-5, -6], [plotW + 5, -6],
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#050a14] flex flex-col">
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between px-5 py-2 border-b border-white/8 bg-black/50 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <Building2 size={17} className="text-blue-400" />
          <div>
            <h3 className="text-sm font-bold text-white leading-none">3D Floor Plan View</h3>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {nFloors > 1 ? `${nFloors} floors stacked · ` : ''}Drag rotate · Scroll zoom · Shift+drag pan
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          <button onClick={() => setDayMode(!dayMode)} className={btn(dayMode)}>{dayMode ? <Sun size={12} /> : <Moon size={12} />}{dayMode ? 'Day' : 'Night'}</button>
          <button onClick={() => setShowLabels(!showLabels)} className={btn(showLabels)}>{showLabels ? <Eye size={12} /> : <EyeOff size={12} />}Labels</button>
          <button onClick={() => setShowFurniture(!showFurniture)} className={btn(showFurniture)}><RotateCcw size={12} />Furniture</button>
          <button onClick={() => setShowRoof(!showRoof)} className={btn(showRoof)}><Building2 size={12} />Roof</button>
          <button onClick={() => setShowCompound(!showCompound)} className={btn(showCompound)}><Box size={12} />Compound</button>
          {nFloors > 1 && (
            <button onClick={() => setSpreadFloors(!spreadFloors)} className={btn(spreadFloors)}><Layers size={12} />{spreadFloors ? 'Apart' : 'Stacked'}</button>
          )}
          <div className="w-px h-4 bg-white/10" />
          <button onClick={handle3DExport} className={btn(false)}><Download size={12} />PNG</button>
          <button onClick={handleExportGLTF} disabled={exportingGltf} className={btn(false) + ' disabled:opacity-40'}><Box size={12} />{exportingGltf ? 'Exporting…' : 'Export GLB'}</button>
          <div className="w-px h-4 bg-white/10" />
          <button onClick={() => setPanel('show3DView', false)} className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"><X size={17} /></button>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative" ref={canvasRef}>
        <ThreeCanvas shadows dpr={[1, 2]} gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}>
          <SceneAccessor sceneRef={threeSceneRef} />
          <PerspectiveCamera makeDefault position={[camX, camY, camZ]} fov={48} near={0.5} far={1500} />
          <OrbitControls enableDamping dampingFactor={0.05} minDistance={8} maxDistance={1000}
            maxPolarAngle={Math.PI / 2.05} target={[sceneW / 2, (spread ? WALL_H : totalH) * 0.35, plotL / 2]} />

          {dayMode ? (
            <Sky sunPosition={[80, 55, 30]} turbidity={3.5} rayleigh={0.6} mieCoefficient={0.002} mieDirectionalG={0.85} />
          ) : (
            <><color attach="background" args={['#050a14']} /><fog attach="fog" args={['#050a14', 60, 280]} /></>
          )}

          <ambientLight intensity={dayMode ? 0.55 : 0.06} color={dayMode ? '#fff8f0' : '#1a2f50'} />
          <directionalLight position={[plotW * 0.8, 70, -15]} intensity={dayMode ? 1.6 : 0} castShadow
            shadow-mapSize-width={4096} shadow-mapSize-height={4096} shadow-camera-far={400}
            shadow-camera-left={-130} shadow-camera-right={130} shadow-camera-top={130} shadow-camera-bottom={-130} shadow-bias={-0.0002} />
          <hemisphereLight skyColor={dayMode ? '#b0d4f5' : '#0a1628'} groundColor={dayMode ? '#a8c880' : '#0f1a10'} intensity={dayMode ? 0.4 : 0.08} />
          {dayMode && <directionalLight position={[-plotW, 25, plotL * 1.2]} intensity={0.3} color="#c8e0ff" />}

          {/* Night interior lights — per floor */}
          {!dayMode && floorsData.map((fl, fi) => (fl.rooms || []).map((room, i) => {
            const cx = offsetX(fi) + px2ft(room.x) + px2ft(room.width) / 2;
            const cz = px2ft(room.y) + px2ft(room.height) / 2;
            return <pointLight key={`pl-${fi}-${i}`} position={[cx, baseY(fi) + WALL_H * 0.8, cz]} intensity={2} color="#fde68a"
              distance={Math.max(px2ft(room.width), px2ft(room.height)) * 2.8} decay={1.5} />;
          }))}

          {/* Grass */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[sceneW / 2, -0.07, plotL / 2]}>
            <planeGeometry args={[sceneW + 160, plotL + 160]} /><meshStandardMaterial color={dayMode ? '#3a5c18' : '#1a2c0a'} roughness={0.95} />
          </mesh>
          {/* Plot base — only in stacked mode (spread floors get their own footing) */}
          {!spread && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[plotW / 2, 0, plotL / 2]}>
              <planeGeometry args={[plotW, plotL]} /><meshStandardMaterial color={dayMode ? '#d4c8a8' : '#2a2418'} roughness={0.88} />
            </mesh>
          )}

          <ContactShadows opacity={0.4} scale={Math.max(sceneW, plotL) * 2.5} blur={2.5} far={WALL_H + 3} resolution={512} color="#000000" position={[sceneW / 2, 0.01, plotL / 2]} />

          {/* Exterior surroundings — only in stacked (realistic) mode */}
          {!spread && <Driveway pw={plotW} ph={plotL} />}
          {!spread && showCompound && <CompoundWall pw={plotW} ph={plotL} />}
          {!spread && trees.map(([tx, tz], i) => <Tree key={i} x={tx} z={tz} />)}

          {/* Floors */}
          {floorsData.map((fl, i) => (
            <React.Fragment key={`floor-${i}`}>
              <Floor3D floor={fl} baseY={baseY(i)} offsetX={offsetX(i)} plot={plot}
                floorLabel={spread ? (fl.label || (i === 0 ? 'Ground Floor' : `Floor ${i + 1}`)) : null}
                showFurniture={showFurniture} showLabels={showLabels} />
              {!spread && i < nFloors - 1 && <Slab plot={plot} y={(i + 1) * storeyH - SLAB / 2} />}
              {spread && showRoof && <Roof3D plot={plot} baseY={0} offsetX={offsetX(i)} key={`roof-${i}`} />}
            </React.Fragment>
          ))}

          {/* Roof on top floor (stacked mode) */}
          {!spread && showRoof && <Roof3D plot={plot} baseY={(nFloors - 1) * storeyH} />}

          {!spread && <Compass pw={plotW} ph={plotL} />}
        </ThreeCanvas>

        {(!walls?.length && !rooms?.length) && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center bg-black/70 backdrop-blur-md rounded-2xl p-10 border border-white/10">
              <div className="text-5xl mb-4">🏗️</div>
              <p className="text-slate-300 text-sm font-semibold">No design loaded</p>
              <p className="text-slate-500 text-xs mt-1">Generate a floor plan with AI first</p>
            </div>
          </div>
        )}
      </div>

      {/* Info bar */}
      <div className="shrink-0 h-9 flex items-center justify-between px-5 border-t border-white/8 bg-black/50 text-xs text-slate-500">
        <div className="flex items-center gap-5">
          <span>Plot: <span className="text-slate-300">{plot?.width_feet || '—'}ft × {plot?.length_feet || '—'}ft</span></span>
          <span className="flex items-center gap-1"><Layers size={11} /> <span className="text-slate-300">{nFloors} floor{nFloors > 1 ? 's' : ''}</span></span>
          <span>Rooms: <span className="text-slate-300">{floorsData.reduce((a, f) => a + (f.rooms?.length || 0), 0)}</span></span>
          <span className="hidden md:inline text-slate-600">Export GLB → open in Blender</span>
        </div>
        <div className="flex items-center gap-3">
          {[
            { col: '#d8c8a8', label: 'Ext. Wall' }, { col: '#7a4a22', label: 'Door' },
            { col: '#bfe3f5', label: 'Window' }, { col: '#c8a870', label: 'Living' },
            { col: '#d4c09a', label: 'Bedroom' }, { col: '#cae4f2', label: 'Bathroom' },
            { col: '#eceadc', label: 'Kitchen' },
          ].map(({ col, label }) => (
            <div key={label} className="flex items-center gap-1"><div className="w-2.5 h-2.5 rounded-sm" style={{ background: col }} /><span>{label}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}
