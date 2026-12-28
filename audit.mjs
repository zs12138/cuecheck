// Each clip is a forward, affine placement. All intervals are half-open.
function shape(value, keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).sort().join('|') !== [...keys].sort().join('|') ||
      !keys.every(k=>Object.hasOwn(value,k))) throw Error('Missing or unsupported field');
}
function span(x) {
  if (!Array.isArray(x) || x.length!==2 || !Number.isSafeInteger(x[0]) ||
      !Number.isSafeInteger(x[1]) || x[0]<0 || x[1]<=x[0]) throw Error('Invalid span');
  return x;
}
function label(id) {
  if (typeof id!=='string' || !id.trim() || id.trim()!==id) throw Error('Missing or ambiguous ID');
}
function union(ranges) {
  const out=[];
  for(const [a,b] of ranges.map(span).sort((p,q)=>p[0]-q[0])) {
    const last=out.at(-1);
    if (last && last[1]>=a) last[1]=Math.max(last[1],b);
    else out.push([a,b]);
  }
  return out;
}
function project({input:[s,e],output:[u,v]},[a,b]) {
  const left=Math.max(s,a), right=Math.min(e,b);
  if (left>=right) return [];
  const n=BigInt(v-u), d=BigInt(e-s);
  return [[u+Number(BigInt(left-s)*n/d), u+Number((BigInt(right-s)*n+d-1n)/d)]];
}
function subtract([a,b], masks) {
  const kept=[];
  for (const [start,end] of masks) {
    if (start>=b) break;
    if (start>a) kept.push([a,start]);
    a=Math.max(a,end);
    if (a>=b) break;
  }
  if (a<b) kept.push([a,b]);
  return kept;
}

export function audit(plan) {
  shape(plan,['complete','clips','withheld','mutes']);
  const {complete,clips,withheld,mutes}=plan;
  if (complete!==true || ![clips,withheld,mutes].every(Array.isArray) ||
      !clips.length || !withheld.length) throw Error('Incomplete edit map');
  const ids=new Set(), sources=new Map();
  for (const clip of clips) {
    shape(clip,['id','source','input','output']);
    label(clip.id); label(clip.source); span(clip.input); span(clip.output);
    if (ids.has(clip.id)) throw Error('Duplicate clip ID');
    ids.add(clip.id);
    sources.set(clip.source,[]);
  }
  for (const w of withheld) {
    shape(w,['source','input']);
    label(w.source);
    if (!sources.has(w.source)) throw Error('Unknown source');
    sources.get(w.source).push(span(w.input));
  }
  const masks=union(mutes);
  const placements=clips.map(clip=>{
    const mapped=union(sources.get(clip.source).flatMap(w=>project(clip,w)));
    return {id:clip.id,mapped,remaining:mapped.flatMap(r=>subtract(r,masks))};
  });
  const review=union(placements.flatMap(c=>c.remaining));
  return {placements,review,ticks:review.reduce((sum,[a,b])=>sum+(b-a),0)};
}
