// The landscape is a 25 m triangular height mesh, not a flat plane.
// Subdivide surfaces at its x, z and diagonal seams before lifting them above it.
import {terrainHeight, TERRAIN_STEP} from '../world-layout.js';

export function fitGroundTriangle(points, uvs, lift, heightAt = terrainHeight) {
  const output = [], grid = TERRAIN_STEP, eps = 1e-7;
  let changed=false;
  const value = (p, axis) => axis === 0 ? p[0] : axis === 1 ? p[2] : p[0] + p[2];
  function emit(poly, axis) {
    if (poly.length < 3) return;
    if (axis === 3) {
      const p=poly.map(v=>{const y=Math.max(v[1],heightAt(v[0],v[2])+lift);if(y>v[1]+1e-6)changed=true;return [v[0],y,v[2],v[3],v[4]];});
      for (let i = 2; i < p.length; i++) {
        const a=p[0],b=p[i-1],c=p[i];
        if(Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))>eps)
          output.push([a,b,c]);
      }
      return;
    }
    const vals = poly.map(p => value(p, axis));
    const cut = (Math.floor((Math.min(...vals) + eps) / grid) + 1) * grid;
    if (Math.max(...vals) <= cut + eps) return emit(poly, axis + 1);
    const left = [], right = [];
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length, p = poly[i], a = vals[i] - cut, b = vals[j] - cut;
      if (a <= eps) left.push(p);
      if (a >= -eps) right.push(p);
      if (a < -eps && b > eps || a > eps && b < -eps) {
        const v = p.map((n, k) => n + (poly[j][k] - n) * a / (a - b));
        left.push(v); right.push(v);
      }
    }
    emit(left, axis + 1); emit(right, axis);
  }
  emit(points.map((p, i) => [...p, ...uvs[i]]), 0);
  // Keep the existing triangle if every terrain-seam intersection was already clear.
  return changed?output:[points.map((p,i)=>[...p,...uvs[i]])];
}

export function groundQuad(writer, points, rect, col, lift, index = null) {
  const uv = [[rect[0],rect[1]],[rect[2],rect[1]],[rect[2],rect[3]],[rect[0],rect[3]]];
  for (const ids of [[0,1,2],[0,2,3]]) {
    for (const tri of fitGroundTriangle(ids.map(i=>points[i]), ids.map(i=>uv[i]), lift)) {
      const p=tri.map(v=>v.slice(0,3)), t=tri.map(v=>v.slice(3));
      writer.tri(...p,...t,col);
      index?.add(...p);
    }
  }
}

// Spatial index of the actual rendered surfaces (including curved edges and junctions).
const CELL=16, key=(i,j)=>i+':'+j;
function barycentric(a,b,c,x,z) {
  const dx=b[0]-a[0], dz=b[2]-a[2], ex=c[0]-a[0], ez=c[2]-a[2], det=dx*ez-dz*ex;
  if(Math.abs(det)<1e-9)return null;
  const u=((x-a[0])*ez-(z-a[2])*ex)/det, v=(dx*(z-a[2])-dz*(x-a[0]))/det;
  return u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7 ? a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]) : null;
}
function distanceSq(a,b,x,z) {
  const dx=b[0]-a[0], dz=b[2]-a[2], t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1)));
  return (x-a[0]-dx*t)**2+(z-a[2]-dz*t)**2;
}
export class GroundSurfaceIndex {
  constructor(){this.cells=new Map();}
  add(a,b,c) {
    const tri=[a,b,c], xs=tri.map(v=>v[0]), zs=tri.map(v=>v[2]);
    for(let i=Math.floor(Math.min(...xs)/CELL);i<=Math.floor(Math.max(...xs)/CELL);i++)
      for(let j=Math.floor(Math.min(...zs)/CELL);j<=Math.floor(Math.max(...zs)/CELL);j++){
        const k=key(i,j); if(!this.cells.has(k))this.cells.set(k,[]);this.cells.get(k).push(tri);
      }
  }
  height(x,z,base=-Infinity) {
    for(const [a,b,c] of this.cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||[]){
      const y=barycentric(a,b,c,x,z);if(y!==null)base=Math.max(base,y);
    }
    return base;
  }
  overlaps(x,z,r=0) {
    for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)
      for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++)
        for(const [a,b,c] of this.cells.get(key(i,j))||[]){
          if(barycentric(a,b,c,x,z)!==null)return true;
          if(r>0 && Math.min(distanceSq(a,b,x,z),distanceSq(b,c,x,z),distanceSq(c,a,x,z))<=r*r)return true;
        }
    return false;
  }
}
