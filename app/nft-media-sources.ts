type PostMedia={ImageURLs?:unknown;VideoURLs?:unknown;PostExtraData?:unknown;ExtraData?:unknown;RepostedPostEntryResponse?:unknown;PostEntryResponse?:unknown}
export function readNFTMedia(value:unknown){
 const images:string[]=[],videos:string[]=[]
 const add=(list:string[],v:unknown)=>{if(typeof v==="string"&&v.length<=4096&&/^(https:\/\/|ipfs:\/\/|ar:\/\/)/i.test(v.trim())&&!list.includes(v.trim()))list.push(v.trim())}
 const walk=(v:unknown,depth:number)=>{if(!v||typeof v!=="object"||depth>3)return;const p=v as PostMedia
 if(Array.isArray(p.ImageURLs))p.ImageURLs.forEach(x=>add(images,x))
 if(Array.isArray(p.VideoURLs))p.VideoURLs.forEach(x=>add(videos,x))
 walk(p.PostEntryResponse,depth+1);walk(p.RepostedPostEntryResponse,depth+1)
 for(const e of [p.PostExtraData,p.ExtraData])if(e&&typeof e==="object"){const r=e as Record<string,unknown>;for(const k of ["ImageURL","image","arweave","ipfs"])add(images,r[k]);add(videos,r.VideoURL)}
 }
 walk(value,0);return {images:images.slice(0,20),videos:videos.slice(0,20)}
}
