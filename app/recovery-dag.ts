import { CarIndexer } from "@ipld/car"
import { CID } from "multiformats/cid"
import { sha256 } from "multiformats/hashes/sha2"
import { exporter, walkPath } from "ipfs-unixfs-exporter"

export async function verifyRecoveryDag(root: string, car: Blob, local: Blob, signal?: AbortSignal, relativePath = "") {
  if (!Number.isSafeInteger(car.size) || car.size <= 0) throw new Error("Ongeldig CAR-bestand")
  const cid = CID.parse(root.trim())
  async function* chunks() {
    const reader=car.stream().getReader()
    try { while(true){signal?.throwIfAborted();const next=await reader.read();if(next.done)break;yield next.value} }
    finally { await reader.cancel().catch(()=>{});reader.releaseLock() }
  }
  const indexer=await CarIndexer.fromIterable(chunks())
  if (!(await indexer.getRoots()).some(r=>r.equals(cid))) throw new Error("Oorspronkelijke CID ontbreekt als CAR-root")
  const index=new Map<string,{offset:number,length:number}>()
  for await (const block of indexer) {
    signal?.throwIfAborted()
    if(index.size>=1000000) throw new Error("CAR-index groter dan een miljoen blokken")
    if(!Number.isSafeInteger(block.blockOffset)||!Number.isSafeInteger(block.blockLength)||block.blockOffset<0||block.blockLength<0||block.blockOffset+block.blockLength>car.size) throw new Error("Ongeldige CAR-blokpositie")
    if(block.blockLength>16*1024*1024) throw new Error("CAR-blok groter dan 16 MiB")
    const key=block.cid.toV1().toString()
    if(!index.has(key))index.set(key,{offset:block.blockOffset,length:block.blockLength})
  }
  const verified = new Set<string>()
  const store = {
    async *get(key: CID) {
      signal?.throwIfAborted()
      const location=index.get(key.toV1().toString())
      if (!location) throw new Error("DAG-blok ontbreekt: " + key)
      const block={bytes:new Uint8Array(await car.slice(location.offset,location.offset+location.length).arrayBuffer())}
      if (key.multihash.code !== sha256.code) throw new Error("Niet ondersteunde blokhash")
      const digest = await sha256.digest(block.bytes)
      if (!CID.create(key.version, key.code, digest).equals(key)) throw new Error("DAG-blok wijkt af")
      verified.add(key.toString())
      yield block.bytes
    }
  }
  const segments=relativePath.split("/")
  if(relativePath && (relativePath.length>4096 || segments.some(x=>!x || x==="." || x===".." || /[\\\x00-\x1f]/.test(x)))) throw new Error("Ongeldig relatief IPFS-pad")
  let target=cid
  if(relativePath){let resolved=false;for await(const step of walkPath(cid.toString()+"/"+relativePath,store,{signal,offline:true})){target=step.cid;resolved=step.remainder.length===0}if(!resolved)throw new Error("IPFS-pad niet volledig gevonden")}
  const entry = await exporter(target, store, { signal, offline: true })
  if (entry.type !== "file" && entry.type !== "raw") throw new Error("Alleen bestand-roots ondersteund")
  const localReader = local.stream().getReader()
  let chunk: Uint8Array<ArrayBufferLike> = new Uint8Array(0), offset = 0, bytes = 0
  try {
    for await (const part of entry.content({ signal, offline: true, blockReadConcurrency: 1 })) {
      signal?.throwIfAborted()
      for (let i=0;i<part.length;) {
        if (offset===chunk.length) { const next=await localReader.read(); if(next.done) return {status:"MISMATCH",verifiedBlocks:verified.size}; chunk=next.value;offset=0; }
        const n=Math.min(part.length-i,chunk.length-offset)
        for(let j=0;j<n;j++) if(part[i+j]!==chunk[offset+j]) return {status:"MISMATCH",verifiedBlocks:verified.size}
        i+=n;offset+=n;bytes+=n
      }
    }
    return {status:bytes===local.size?"DAG_CONTENT_MATCH":"MISMATCH",verifiedBlocks:verified.size,bytes,root:cid.toString(),relativePath,targetCid:target.toString(),blockchainLinkVerified:false}
  } finally { await localReader.cancel().catch(()=>{});localReader.releaseLock() }
}
