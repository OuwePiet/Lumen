export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file"

async function hashRecoveryZip(blob: Blob, signal?: AbortSignal) {
  // Use the existing streaming SHA-256 implementation; avoid buffering large ZIPs.
  const path = "/recovery-hashes/sha2.js";
  const { sha256 } = await import(/* webpackIgnore: true */ path);
  const hash = sha256.create(), reader = blob.stream().getReader();
  let localSha256: string;
  try {
    while (true) { if(signal?.aborted) throw new DOMException("Afgebroken","AbortError"); const chunk=await reader.read(); if(chunk.done)break; hash.update(chunk.value); }
    localSha256=Array.from(hash.digest() as Uint8Array,b=>b.toString(16).padStart(2,"0")).join("");
  } finally { reader.releaseLock(); hash.destroy(); }
  return localSha256;
}

export async function verifyDriveZipChecksum(token: string, id: string, blob: Blob, signal?: AbortSignal, expectedSha256?: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new Error("Ongeldig Drive-bestand");
  const localSha256=expectedSha256 ?? await hashRecoveryZip(blob,signal);
  const response=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"?fields=id,size,sha256Checksum,trashed", {headers:{Authorization:"Bearer "+token},signal,cache:"no-store",redirect:"error"});
  if(!response.ok) return {status:"CHECK_UNAVAILABLE",localSha256,remoteSha256:null,bytes:blob.size};
  const meta=await response.json();
  const remoteSha256=typeof meta.sha256Checksum==="string"&&/^[a-f0-9]{64}$/i.test(meta.sha256Checksum)?meta.sha256Checksum.toLowerCase():null;
  const status=meta.id!==id||meta.trashed!==false||Number(meta.size)!==blob.size?"MISMATCH":!remoteSha256?"CHECK_UNAVAILABLE":remoteSha256===localSha256?"DRIVE_CHECKSUM_MATCH":"MISMATCH";
  return {status,localSha256,remoteSha256,bytes:blob.size};
}

export async function uploadRecoveryZip(token: string, folderId: string, name: string, blob: Blob, signal?: AbortSignal) {
  if (!token || !/^[A-Za-z0-9_-]+$/.test(folderId) || !name.endsWith(".zip")) throw new Error("Ongeldige Google Drive-bestemming")
  const localSha256 = await hashRecoveryZip(blob,signal);
  const start = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-Upload-Content-Type": "application/zip", "X-Upload-Content-Length": String(blob.size) },
    body: JSON.stringify({ name, parents: [folderId], mimeType: "application/zip" }), signal, redirect: "error",
  })
  if (!start.ok) throw new Error(`Google Drive: ${start.status}`)
  const location = start.headers.get("location")
  if (!location || new URL(location).origin !== "https://www.googleapis.com") throw new Error("Google Drive-uploadadres ontbreekt")
  const result = await fetch(location, { method: "PUT", headers: { "Content-Type": "application/zip" }, body: blob, signal, redirect: "error" })
  if (!result.ok) throw new Error(`Google Drive-upload: ${result.status}`)
  const file = await result.json()
  if (!file.id || Number(file.size) !== blob.size) throw new Error("Google Drive-opslag niet bevestigd")
  const integrity = await verifyDriveZipChecksum(token, String(file.id), blob, signal, localSha256).catch(()=>({status:"CHECK_UNAVAILABLE",localSha256,remoteSha256:null,bytes:blob.size}));
  return { id: String(file.id), name: String(file.name), size: Number(file.size), integrity }
}

let googleScripts: Promise<void> | undefined
function loadScript(src: string) { return new Promise<void>((resolve,reject)=>{const s=document.createElement("script");s.src=src;s.onload=()=>resolve();s.onerror=()=>reject(new Error("Google-software kon niet laden"));document.head.append(s)}) }
export async function prepareGooglePicker() {
  googleScripts ??= Promise.all([loadScript("https://accounts.google.com/gsi/client"),loadScript("https://apis.google.com/js/api.js")]).then(()=>new Promise<void>((resolve,reject)=>{(window as any).gapi.load("picker",{callback:resolve,onerror:reject,timeout:15000,ontimeout:reject})})).catch(e=>{googleScripts=undefined;throw e});
  await googleScripts
}
export function chooseGoogleFolder(): Promise<{token:string;folderId:string;name:string}> {
  const clientId=process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID, key=process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY;
  if(!clientId||!key)return Promise.reject(new Error("Google-configuratie ontbreekt"));
  return new Promise((resolve,reject)=>{const g=(window as any).google; if(!g?.accounts?.oauth2||!g?.picker){reject(new Error("Google Picker nog niet geladen"));return}
    const client=g.accounts.oauth2.initTokenClient({client_id:clientId,scope:DRIVE_SCOPE,error_callback:()=>reject(new Error("Google-toestemming afgebroken")),callback:(r:any)=>{if(r.error||!r.access_token){reject(new Error("Google-toestemming ontbreekt"));return}try{const p=g.picker;const view=new p.DocsView(p.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true);new p.PickerBuilder().addView(view).addView(new p.DocsView(p.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true).setOwnedByMe(false)).setOAuthToken(r.access_token).setDeveloperKey(key).setAppId(clientId.split("-")[0]).setOrigin(window.location.origin).setCallback((d:any)=>{if(d.action===p.Action.CANCEL)reject(new Error("Geen map gekozen"));if(d.action===p.Action.PICKED){const f=d.docs?.[0];if(!f?.id||f.mimeType!=="application/vnd.google-apps.folder"){reject(new Error("Kies een Google Drive-map"));return}resolve({token:r.access_token,folderId:f.id,name:f.name})}}).build().setVisible(true)}catch(e){reject(e)}}});client.requestAccessToken({prompt:"consent"})
  })
}

export function renewGoogleToken(): Promise<string> {
  return new Promise((resolve,reject)=>{
    const g=(window as any).google; const clientId=process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if(!clientId||!g?.accounts?.oauth2){reject(new Error('Google-toestemming niet beschikbaar'));return}
    const client=g.accounts.oauth2.initTokenClient({client_id:clientId,scope:DRIVE_SCOPE,error_callback:()=>reject(new Error('Google-toestemming afgebroken')),callback:(r:any)=>{if(r.error||!r.access_token)reject(new Error('Google-toestemming ontbreekt'));else resolve(r.access_token)}});
    client.requestAccessToken({prompt:''});
  });
}

async function driveRequest(token: string, path: string, signal?: AbortSignal, init: RequestInit = {}) {
  const response = await fetch('https://www.googleapis.com/drive/v3/' + path, {...init, signal, headers:{...init.headers, Authorization:`Bearer ${token}`}})
  if (!response.ok) throw new Error(`Google Drive: ${response.status}`)
  return response
}
export function chooseRecoveryArchives(token: string): Promise<{id:string;name:string}[]> {
  return new Promise((resolve,reject)=>{
    const p=(window as any).google?.picker, key=process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY, clientId=process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if(!p||!key||!clientId){reject(new Error('Google Picker niet beschikbaar'));return}
    const view=new p.DocsView(p.ViewId.DOCS).setMimeTypes('application/zip,application/x-zip-compressed');
    new p.PickerBuilder().addView(view).enableFeature(p.Feature.MULTISELECT_ENABLED).setOAuthToken(token).setDeveloperKey(key).setAppId(clientId.split('-')[0]).setOrigin(window.location.origin).setCallback((d:any)=>{
      if(d.action===p.Action.CANCEL)reject(new Error('Geen ZIP gekozen'));
      if(d.action===p.Action.PICKED)resolve((d.docs??[]).filter((f:any)=>/^[A-Za-z0-9_-]+$/.test(f.id)&&/^VIA_Recovery_[A-Za-z0-9_]+_\d+\.zip$/.test(f.name)).map((f:any)=>({id:f.id,name:f.name})))
    }).build().setVisible(true)
  })
}
export async function readRecoveryArchive(token:string,id:string,folderId:string,signal?:AbortSignal){
  if(!/^[A-Za-z0-9_-]+$/.test(id))throw new Error('Ongeldig ZIP-bestand');
  const meta=await (await driveRequest(token,`files/${id}?fields=id,name,size,parents,trashed&supportsAllDrives=true`,signal)).json();
  if(meta.trashed||!meta.parents?.includes(folderId)||!/^VIA_Recovery_[A-Za-z0-9_]+_\d+\.zip$/.test(meta.name)||!Number.isSafeInteger(Number(meta.size))||Number(meta.size)<=0||Number(meta.size)>250000000)throw new Error('ZIP buiten gekozen map of boven 250 MB');
  const response=await driveRequest(token,`files/${id}?alt=media&supportsAllDrives=true`,signal,{redirect:"error"});
  if(!response.body)throw new Error('ZIP-download ontbreekt');
  const reader=response.body.getReader(),chunks:BlobPart[]=[];let bytes=0;
  try{while(true){const chunk=await reader.read();if(chunk.done)break;bytes+=chunk.value.byteLength;if(bytes>Number(meta.size)||bytes>250000000)throw new Error('ZIP-downloadgrens overschreden');chunks.push(new Uint8Array(chunk.value));}}
  catch(e){await reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}
  const blob=new Blob(chunks,{type:'application/zip'});
  const integrity=await verifyDriveZipChecksum(token,id,blob,signal);
  if(integrity.status!=='DRIVE_CHECKSUM_MATCH')throw new Error('SHA-256-downloadcontrole niet bevestigd');
  if(blob.size!==Number(meta.size))throw new Error('ZIP-grootte wijkt af');
  return blob;
}

const folderMime='application/vnd.google-apps.folder';
function driveQuote(value:string){return value.replace(/\\/g,'\\\\').replace(/'/g,"\\'")}
async function findDriveChildren(token:string,parent:string,name:string,signal?:AbortSignal){
  const q=`'${driveQuote(parent)}' in parents and name = '${driveQuote(name)}' and trashed = false`;
  const params=new URLSearchParams({q,fields:'nextPageToken,files(id,name,mimeType,size,sha256Checksum)',pageSize:'100',supportsAllDrives:'true',includeItemsFromAllDrives:'true'});
  const result=await (await driveRequest(token,'files?'+params,signal)).json();
  if(result.nextPageToken||result.files?.length>1)throw new Error('Meerdere bestanden met dezelfde naam: '+name);
  return result.files?.[0];
}
export async function ensureRecoveryFolder(token:string,parent:string,name:string,signal?:AbortSignal){
  if(!name||name==='.'||name==='..'||/[\\/\x00-\x1f]/.test(name))throw new Error('Ongeldige mapnaam');
  const existing=await findDriveChildren(token,parent,name,signal);
  if(existing){if(existing.mimeType!==folderMime)throw new Error('Mapnaam bestaat als bestand');return String(existing.id)}
  const created=await (await driveRequest(token,'files?fields=id&supportsAllDrives=true',signal,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,parents:[parent],mimeType:folderMime})})).json();
  if(!created.id)throw new Error('Map niet bevestigd');return String(created.id);
}
export async function saveRecoveryEntry(token:string,parent:string,name:string,blob:Blob,sha256:string,signal?:AbortSignal){
  if(!name||name==='.'||name==='..'||/[\\/\x00-\x1f]/.test(name)||!/^[a-f0-9]{64}$/.test(sha256))throw new Error('Ongeldig herstelbestand');
  const existing=await findDriveChildren(token,parent,name,signal);
  if(existing){if(Number(existing.size)===blob.size&&existing.sha256Checksum===sha256)return 'skipped';throw new Error('Bestaand bestand wijkt af: '+name)}
  const start=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,size,sha256Checksum',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json','X-Upload-Content-Type':'application/octet-stream','X-Upload-Content-Length':String(blob.size)},body:JSON.stringify({name,parents:[parent],mimeType:'application/octet-stream'}),signal});
  if(!start.ok)throw new Error(`Google Drive: ${start.status}`);
  const location=start.headers.get('location');if(!location||new URL(location).origin!=='https://www.googleapis.com')throw new Error('Uploadadres ontbreekt');
  const response=await fetch(location,{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:blob,signal});
  if(!response.ok)throw new Error(`Google Drive-upload: ${response.status}`);
  const result=await response.json();if(!result.id||Number(result.size)!==blob.size||result.sha256Checksum!==sha256)throw new Error('SHA-256-opslagcontrole niet bevestigd: '+name);
  return 'saved';
}
