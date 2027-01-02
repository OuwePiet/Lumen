"use client"
import {useEffect,useRef,useState} from "react"
import {useUI,readingCodes,chooseReading,useReadingChoice,useReadingCode,selectInterface,languageNames,interfaceCodes} from "./via-ui"
import {PUBLICATION_LANGUAGES,type PublicationLanguage} from "./via-local-settings"
import LanguageFlag from "./via-language-flag"

function LanguagePicker({kind,title,codes,current,onPick,automatic,names}:{
  kind:string; title:string; codes:string[]; current:string; onPick:(code:string)=>void; automatic?:string; names:string[]
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const {ui}=useUI()
  const [shown,setShown]=useState(false)
  const effective=useReadingCode()
  useEffect(()=>{
    if(!shown)return
    const box=dialog.current
    if(!box)return
    box.showModal()
    const active=box.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    active?.focus({preventScroll:true})
    active?.scrollIntoView({block:"nearest"})
  },[shown])
  return <div className="min-w-0 text-sm" data-language-picker={kind}>
    <span>{title}</span>
    <button type="button" aria-haspopup="dialog" aria-expanded={shown} aria-label={title+" · "+(current?names[codes.indexOf(current)]:automatic)} onClick={()=>setShown(true)}
      className="flex w-full min-h-11 items-center gap-2 rounded-lg border border-zinc-700 bg-[#0b2015] px-2 text-white">
      <LanguageFlag code={current||effective}/><span className="min-w-0 flex-1 text-left break-words">{current?names[codes.indexOf(current)]:automatic}</span><span aria-hidden="true">⌄</span>
    </button>
    {shown && <dialog ref={dialog} onClose={()=>setShown(false)} aria-label={title} className="m-auto w-[min(24rem,92vw)] rounded-2xl border border-[#39684e] bg-[#0b2015] text-white backdrop:bg-black/65">
      <div className="flex items-center justify-between p-3"><strong>{title}</strong>
        <button type="button" className="min-h-11 px-3" onClick={()=>dialog.current?.close()}>{ui("close")} ×</button>
      </div>
      <div className="max-h-[60dvh] overflow-y-auto overscroll-contain px-2 pb-3">
        {automatic&&<button type="button" className="min-h-11 w-full text-left px-3" onClick={()=>{onPick("");dialog.current?.close()}}>{automatic}</button>}
        {codes.map((code,i)=><button type="button" key={code} data-code={code} aria-pressed={current===code}
          className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-white/10 aria-pressed:bg-[#27573f]"
          onClick={()=>{onPick(code);dialog.current?.close()}}>
          <LanguageFlag code={code}/><span className="flex-1">{names[i]}</span><small>{code.toUpperCase()}</small>
        </button>)}
      </div>
    </dialog>}
  </div>
}

export function ReadingPicker(){
  const {ui,locale}=useUI()
  const value=useReadingChoice()
  const [ready,setReady]=useState(false)
  useEffect(()=>setReady(true),[])
  const names=ready && typeof Intl.DisplayNames==="function"?new Intl.DisplayNames([locale],{type:"language"}):null
  return <LanguagePicker kind="reading" title={ui("reader")} current={value} onPick={chooseReading}
    automatic={ui("follow")+" ("+locale.toUpperCase()+")"} codes={readingCodes} names={readingCodes.map(c=>names?.of(c)??c)}/>
}

export function PublicationPicker({value,onChange}:{value:PublicationLanguage;onChange:(v:PublicationLanguage)=>void}){
  const {ui}=useUI()
  return <LanguagePicker kind="publication" title={ui("author")} current={interfaceCodes[PUBLICATION_LANGUAGES.indexOf(value)]}
    codes={interfaceCodes} names={languageNames} onPick={code=>onChange(PUBLICATION_LANGUAGES[interfaceCodes.indexOf(code)])}/>
}

export function LanguagePreferences(){
  const {ui,locale}=useUI()
  return <section className="my-4 grid gap-4 sm:grid-cols-2">
    <LanguagePicker kind="interface" title={ui("interface")} current={locale} codes={interfaceCodes}
      names={languageNames} automatic="Auto" onPick={code=>selectInterface(code||"auto")}/>
    <ReadingPicker/>
  </section>
}
