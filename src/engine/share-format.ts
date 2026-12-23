/** Small, versioned text exchange; no career data or code execution. */
export const SHARE_LIMIT=64*1024;
export type ShareKind='tactic'|'set-piece';
export const object=(v:unknown):Record<string,unknown>=>{
  if(!v||typeof v!=='object'||Array.isArray(v))throw Error('invalid');
  return v as Record<string,unknown>;
};
export function choice<T extends string>(value:unknown,allowed:readonly T[]):T{
  if(typeof value!=='string'||!allowed.includes(value as T))throw Error('invalid');
  return value as T;
}
export function shareName(v:unknown,max:number):string{
  if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw Error('invalid');
  return v.trim();
}
export function envelope(text:string,kind:ShareKind):Record<string,unknown>{
  if(text.length>SHARE_LIMIT)throw Error('invalid');
  const raw=object(JSON.parse(text));
  if(raw.format!=='football-dynasty'||raw.version!==1||raw.kind!==kind)throw Error('invalid');
  return raw;
}
export function encodeShare(kind:ShareKind,payload:Record<string,unknown>):string{
  const text=JSON.stringify({format:'football-dynasty',version:1,kind,...payload},null,2);
  if(text.length>SHARE_LIMIT)throw Error('invalid');
  return text;
}
export function uniqueShareName(name:string,used:readonly string[],max:number):string{
  const names=new Set(used.map(n=>n.toLowerCase()));
  let candidate=name;
  for(let i=2;names.has(candidate.toLowerCase());i++){
    const suffix=' ('+i+')';candidate=name.slice(0,max-suffix.length)+suffix;
  }
  return candidate;
}
