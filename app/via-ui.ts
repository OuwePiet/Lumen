"use client"
import {useSyncExternalStore} from "react"
import {VIA_LANGUAGES,VIA_SETTINGS_EVENT,readViaLocalSettings,readViaWorldLocale,saveViaLocalSettings,resetViaWorldLocale} from "./via-local-settings"
import labels from "./via-ui-labels.json"

export const codes = {Dutch:"nl",English:"en",French:"fr",Spanish:"es",Chinese:"zh",Hindi:"hi"} as const
export const readingCodes = "nl en fr es zh hi ar de pt it ja ko ru tr pl uk vi id ms th ta te bn mr gu kn ml pa af sq am hy az eu be bs bg ca ceb hr cs da et fi gl ka el he hu is ga lv lt mk mt no ro sr sk sl sv cy fa ur sw zu yo ha ig so ne si km lo my mn kk uz ps sd or as sa fil jv su mg ny rw sn st xh eo la lb fy gd ht haw mi".split(" ")
const key = "via:reading:v1"
let pending: string | undefined
export function readingChoice(){
  try {return pending ?? localStorage.getItem(key) ?? ""} catch {return pending ?? ""}
}
export function chooseReading(code:string) {
  if(code && !readingCodes.includes(code)) return
  try {localStorage.setItem(key,code);pending=undefined} catch {pending=code}
  window.dispatchEvent(new Event(VIA_SETTINGS_EVENT))
}
export function targetCode(){
  const code = readingChoice() || readViaWorldLocale().split("-")[0]
  return readingCodes.includes(code)?code:codes[readViaLocalSettings().interfaceLanguage]
}
function subscribe(fn:()=>void){
  const events=[VIA_SETTINGS_EVENT,"storage","languagechange","pageshow"]
  events.forEach(e=>window.addEventListener(e,fn))
  return ()=>events.forEach(e=>window.removeEventListener(e,fn))
}
export function useReadingCode(){return useSyncExternalStore(subscribe,targetCode,()=>"en")}
export function useReadingChoice(){return useSyncExternalStore(subscribe,readingChoice,()=>"")}
export const interfaceCodes = "nl en fr es zh hi ta te bn mr gu kn ml pa".split(" ")
export const languageNames = "Nederlands|English|Français|Español|中文|हिन्दी|தமிழ்|తెలుగు|বাংলা|मराठी|ગુજરાતી|ಕನ್ನಡ|മലയാളം|ਪੰਜਾਬੀ".split("|")
export function selectInterface(code:string){
  if(code==="auto"){resetViaWorldLocale();return}
  const i=interfaceCodes.indexOf(code)
  if(i<0)return
  saveViaLocalSettings({interfaceLanguage:VIA_LANGUAGES[i]??"English"},true,code)
}
export function interfaceCode(){
  const raw=readViaWorldLocale().toLowerCase().split("-")[0]
  return interfaceCodes.includes(raw)?raw:codes[readViaLocalSettings().interfaceLanguage]
}
export function useUI(){
  const locale=useSyncExternalStore(subscribe,interfaceCode,()=>"en")
  const index=interfaceCodes.indexOf(locale)
  return {locale,index,ui:(key:keyof typeof labels)=>labels[key][index]??labels[key][1]}
}
