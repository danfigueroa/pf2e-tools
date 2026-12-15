import { useEffect, useRef } from 'react';
import { chrome, gold, green, onFrame } from '../../../theme';
import { useReducedMotion } from '../../../motion/motion';

type Vec = [number, number, number];
const dot = (a: Vec, b: Vec) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const sub = (a: Vec, b: Vec): Vec => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const unit = (v: Vec): Vec => {
  const length = Math.hypot(...v);
  return [v[0]/length, v[1]/length, v[2]/length];
};
const cross = ([a,b,c]: Vec, [x,y,z]: Vec): Vec => [b*z-c*y, c*x-a*z, a*y-b*x];

// Icosaedro regular. As arestas têm comprimento 2. Cada face guarda seus
// eixos locais para girar o dado até o número escolhido ficar de frente.
const phi = (1 + Math.sqrt(5)) / 2;
const vertices: Vec[] = [];
for (const a of [-1, 1]) for (const b of [-phi, phi]) {
  vertices.push([0,a,b], [b,0,a], [a,b,0]);
}
const faces: { right: Vec; down: Vec; normal: Vec; number: number }[] = [];
const adjacent = (p: Vec, q: Vec) => Math.abs(Math.hypot(...sub(p, q)) - 2) < .001;
for (const top of vertices) for (const a of vertices) for (const b of vertices) {
  if (vertices.indexOf(top) >= Math.min(vertices.indexOf(a), vertices.indexOf(b))) continue;
  if (!adjacent(top,a) || !adjacent(a,b) || !adjacent(top,b)) continue;
  const right = unit(sub(b,a));
  const normal = unit(cross(right, sub(a,top)));
  if (dot(normal, top) < 0) continue;
  const opposite = faces.find(f => dot(normal, f.normal) < -.999);
  faces.push({ right, down: cross(normal, right), normal, number: opposite ? 21 - opposite.number : 1 + faces.filter(f => f.number <= 10).length });
}

const rotate = ([x,y,z]: Vec, pitch: number, yaw: number): Vec => {
  const v = y*Math.cos(pitch) - z*Math.sin(pitch);
  const w = y*Math.sin(pitch) + z*Math.cos(pitch);
  return [x*Math.cos(yaw) + w*Math.sin(yaw), v, w*Math.cos(yaw) - x*Math.sin(yaw)];
};

function paint(ctx: CanvasRenderingContext2D, value: number, remaining: number) {
  const target = faces.find(f => f.number === value)!;
  const project = (p: Vec) => rotate([dot(p,target.right), dot(p,target.down), dot(p,target.normal)], remaining*7, remaining*10);
  const light = unit([-.45, -.6, 1]);
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,320,320);
  for (const face of faces) {
    const n = project(face.normal);
    if (n[2] <= 0) continue;
    const [x,y] = project(face.right);
    const [u,v] = project(face.down);
    // Projeção ortográfica do centro, à distância do raio inscrito.
    const r = Math.sqrt(phi*phi + 1 - 4/3);
    ctx.setTransform(83*x,83*y,83*u,83*v,160+83*r*n[0],160+83*r*n[1]);
    const lit = dot(n,light);
    const surface = ctx.createLinearGradient(-.55,-.94,.6,.7);
    surface.addColorStop(0, lit > .5 ? onFrame.paper : lit > 0 ? gold.bright : gold.main);
    surface.addColorStop(1, lit > .65 ? gold.bright : lit > .1 ? gold.main : green.main);
    ctx.beginPath();
    ctx.moveTo(0,-2/Math.sqrt(3));
    ctx.lineTo(1,1/Math.sqrt(3));
    ctx.lineTo(-1,1/Math.sqrt(3));
    ctx.closePath();
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.strokeStyle = green.deepest;
    ctx.lineJoin = 'round';
    ctx.lineWidth = .05;
    ctx.stroke();
    ctx.scale(.9,.9);
    ctx.strokeStyle = chrome.text;
    ctx.lineWidth = .014;
    ctx.stroke();
    ctx.scale(.01,.01);
    ctx.font = n[2] > .95 ? 'bold 79px Georgia, serif' : 'bold 58px Georgia, serif';
    ctx.fillStyle = green.deepest;
    ctx.textAlign = 'center';
    ctx.globalAlpha = n[2] > .95 ? 1 : .58;
    ctx.fillText(String(face.number),0,22);
    ctx.globalAlpha = 1;
  }
}

/** O resultado vem da demonstração. Só a rotação curta usa quadros de animação. */
export function D20({ value, animate }: { value: number; animate: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const settled = useRef(false);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    if (!animate || reduced || settled.current) {
      settled.current = true;
      return paint(ctx, value, 0);
    }
    let frame = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start)/900));
      paint(ctx, value, (1-t)**2);
      if (t < 1) frame = requestAnimationFrame(draw);
      else settled.current = true;
    };
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [animate, reduced, value]);
  return <canvas aria-hidden ref={canvas} width={320} height={320} style={{ width: '100%', height: '100%', display: 'block' }} />;
}
