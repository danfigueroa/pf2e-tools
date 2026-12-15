import { useEffect, useRef } from 'react';
import { chrome, gold, green, onFrame } from '../theme';
import { inkOn } from './diceShapes';
import { useReducedMotion } from './motion';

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

// Clareia o pigmento voltado à luz e escurece as faces laterais.
// O valor permanece legível mesmo nos dois extremos da paleta.
function shade(hex: string, amount: number) {
  const component = (i: number) => {
    const channel = parseInt(hex.slice(i,i+2),16)
    return Math.round(channel + ((amount > 0 ? 255 : 0) - channel) * Math.abs(amount))
  }
  return `rgb(${component(1)},${component(3)},${component(5)})`
}

function paintD20(ctx: CanvasRenderingContext2D, value: number, remaining: number, color?: string) {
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
    surface.addColorStop(0, color ? shade(color, .48*lit) : lit > .5 ? onFrame.paper : lit > 0 ? gold.bright : gold.main);
    surface.addColorStop(1, color ? shade(color, .46*lit-.5) : lit > .65 ? gold.bright : lit > .1 ? gold.main : green.main);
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
    ctx.fillStyle = color ? inkOn(color) : green.deepest;
    ctx.textAlign = 'center';
    ctx.globalAlpha = n[2] > .95 ? 1 : .58;
    ctx.fillText(String(face.number),0,22);
    ctx.globalAlpha = 1;
  }
}

// Os vértices de cada sólido são fixos. As faces são os planos de apoio
// do conjunto de vértices, calculados uma única vez por tipo de dado.
const corners: Vec[] = []
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push([x,y,z])
const pointsFor = (sides: number): Vec[] => {
  if (sides === 4) return corners.filter(([x,y,z]) => x*y*z > 0)
  if (sides === 6) return corners
  if (sides === 8) return [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
  if (sides === 12) return faces.map(f => f.normal)
  const h = 1.15
  const step = Math.PI/5
  const offset = h*(1-Math.cos(step))/(1+Math.cos(step))
  const ring = Array.from({length:10}, (_,i): Vec => [Math.cos(step*i),Math.sin(step*i),i%2 ? -offset : offset])
  return [...ring, [0,0,h], [0,0,-h]]
}

function mesh(sides: number) {
  const points = pointsFor(sides)
  const radius = Math.max(...points.map(p => Math.hypot(...p)))
  const polygons: {normal: Vec; corners: Vec[]; right: Vec; down: Vec}[] = []
  for (let i=0; i<points.length; i++) for (let j=i+1; j<points.length; j++) for (let k=j+1; k<points.length; k++) {
    const a = points[i]
    const n = unit(cross(sub(points[j],a), sub(points[k],a)))
    const normal = dot(n,a)>0 ? n : sub([0,0,0],n)
    if (polygons.some(f => dot(f.normal,normal)>.99999) || points.some(p => dot(sub(p,a),normal)>.00001)) continue
    const plane = points.filter(p => Math.abs(dot(sub(p,a),normal))<.00001)
    const down = unit(cross(normal, Math.abs(normal[0])<.9 ? [1,0,0] : [0,1,0]))
    const right = cross(down,normal)
    const angle = (p:Vec) => Math.atan2(dot(p,down),dot(p,right))
    polygons.push({normal, right, down, corners:plane.sort((p,q) => angle(p)-angle(q))})
  }
  return {polygons, radius}
}
const meshes = new Map<number, ReturnType<typeof mesh>>()

function paintSolid(ctx: CanvasRenderingContext2D, sides: number, value: number, remaining: number, tens: boolean, units: boolean, color?: string) {
  let solid = meshes.get(sides)
  if (!solid) { solid = mesh(sides); meshes.set(sides,solid) }
  const front = solid.polygons[(value+sides-1)%sides]
  const project = (p:Vec) => rotate([dot(p,front.right),dot(p,front.down),dot(p,front.normal)],remaining*8,remaining*11)
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,320,320)
  const scale = 154/solid.radius
  ctx.setTransform(scale,0,0,scale,160,160)
  solid.polygons.forEach((face,i) => {
    const n = project(face.normal)
    if (n[2]<=0) return
    const light = dot(n,unit([-.4,-.55,1]))
    const pts = face.corners.map(project)
    const gradient = ctx.createLinearGradient(0,-.8,0,.8)
    gradient.addColorStop(0,color ? shade(color,.48*light) : light>.45 ? onFrame.paper : gold.bright)
    gradient.addColorStop(1,color ? shade(color,.46*light-.5) : light>.6 ? gold.bright : light>0 ? gold.main : green.deepest)
    ctx.fillStyle = gradient
    ctx.beginPath()
    for (const [x,y] of pts) ctx.lineTo(x,y)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = green.deepest
    ctx.lineWidth = 4/scale
    ctx.lineJoin = 'round'
    ctx.stroke()
    if (n[2]<.38) return
    const [x,y] = project(face.right)
    const [u,v] = project(face.down)
    const center = (axis:number) => pts.reduce((sum,p)=>sum+p[axis],0)/pts.length
    ctx.save()
    ctx.transform(x,y,u,v,center(0),center(1))
    ctx.scale(1/scale,1/scale)
    ctx.font = sides===10 ? 'bold 62px Georgia, serif' : 'bold 78px Georgia, serif'
    ctx.fillStyle = color ? inkOn(color) : green.deepest
    ctx.textAlign = 'center'
    ctx.globalAlpha = n[2]>.9 ? 1 : .45
    ctx.fillText(tens ? String((i+1)%10)+'0' : String(units ? (i+1)%10 : i+1),0,22)
    ctx.restore()
  })
}

/** Cada lançamento recebe uma instância identificada pela rolagem. O canvas nunca sorteia valores. */
interface DieProps { color?: string; value: number; animate: boolean; duration?: number; sides?: number; tens?: boolean; units?: boolean }
export function D20(props: DieProps) {
  return <SolidDie {...props} sides={20} />
}

export function Die3D(props: DieProps) {
  if (props.sides !== 100) return <SolidDie {...props} />
  return <div style={{ display:'flex', alignItems:'center', height:'100%' }}>
    <div style={{width:'50%'}}><SolidDie {...props} sides={10} value={Math.floor(props.value/10)%10} tens /></div>
    <div style={{width:'50%'}}><SolidDie {...props} sides={10} value={props.value%10} units /></div>
  </div>
}

function SolidDie({ color, value, animate, duration=900, sides=20, tens=false, units=false }: DieProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const settled = useRef(false);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const paint = (remaining: number) => sides === 20 ? paintD20(ctx, value, remaining, color) : paintSolid(ctx, sides, value, remaining, tens, units, color)
    if (!animate || reduced || settled.current) {
      settled.current = true;
      return paint(0);
    }
    let frame = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start)/duration));
      paint((1-t)**2);
      if (t < 1) frame = requestAnimationFrame(draw);
      else settled.current = true;
    };
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [animate, reduced, value, duration, sides, tens, units, color]);
  return <canvas aria-hidden ref={canvas} width={320} height={320} style={{ width: '100%', height: '100%', display: 'block' }} />;
}
