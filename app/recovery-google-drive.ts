export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file"

export async function uploadRecoveryZip(token: string, folderId: string, name: string, blob: Blob, signal?: AbortSignal) {
  if (!token || !/^[A-Za-z0-9_-]+$/.test(folderId) || !name.endsWith(".zip")) throw new Error("Ongeldige Google Drive-bestemming")
  const start = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-Upload-Content-Type": "application/zip", "X-Upload-Content-Length": String(blob.size) },
    body: JSON.stringify({ name, parents: [folderId], mimeType: "application/zip" }), signal,
  })
  if (!start.ok) throw new Error(`Google Drive: ${start.status}`)
  const location = start.headers.get("location")
  if (!location || new URL(location).origin !== "https://www.googleapis.com") throw new Error("Google Drive-uploadadres ontbreekt")
  const result = await fetch(location, { method: "PUT", headers: { "Content-Type": "application/zip" }, body: blob, signal })
  if (!result.ok) throw new Error(`Google Drive-upload: ${result.status}`)
  const file = await result.json()
  if (!file.id || Number(file.size) !== blob.size) throw new Error("Google Drive-opslag niet bevestigd")
  return { id: String(file.id), name: String(file.name), size: Number(file.size) }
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
    const client=g.accounts.oauth2.initTokenClient({client_id:clientId,scope:DRIVE_SCOPE,error_callback:()=>reject(new Error("Google-toestemming afgebroken")),callback:(r:any)=>{if(r.error||!r.access_token){reject(new Error("Google-toestemming ontbreekt"));return}try{const p=g.picker;const view=new p.DocsView(p.ViewId.FOLDERS).setIncludeFolders(true).setSelectFolderEnabled(true);new p.PickerBuilder().addView(view).setOAuthToken(r.access_token).setDeveloperKey(key).setAppId(clientId.split("-")[0]).setOrigin(window.location.origin).setCallback((d:any)=>{if(d.action===p.Action.CANCEL)reject(new Error("Geen map gekozen"));if(d.action===p.Action.PICKED){const f=d.docs?.[0];if(!f?.id||f.mimeType!=="application/vnd.google-apps.folder"){reject(new Error("Kies een Google Drive-map"));return}resolve({token:r.access_token,folderId:f.id,name:f.name})}}).build().setVisible(true)}catch(e){reject(e)}}});client.requestAccessToken({prompt:"consent"})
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
