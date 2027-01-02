"use client"
import {useEffect,useState} from "react"
import {useUI,readingCodes,chooseReading,useReadingChoice,selectInterface,languageNames,interfaceCodes} from "./via-ui"
export function ReadingPicker(){
  const {ui,locale}=useUI()
  const value=useReadingChoice()
  const current=locale
  const [ready,setReady]=useState(false)
  useEffect(()=>setReady(true),[])
  const names=ready && typeof Intl.DisplayNames==="function"?new Intl.DisplayNames([locale],{type:"language"}):null
  return <label className="block min-w-0 text-sm">{ui("reader")}
    <select className="block w-full min-h-11 rounded-lg bg-[#0b2015] px-2 text-white" value={value} onChange={e=>chooseReading(e.target.value)}>
      <option value="">{ui("follow")} ({current.toUpperCase()})</option>
      {readingCodes.map(c=><option key={c} value={c}>{names?.of(c)??c}</option>)}
    </select>
  </label>
}
export function LanguagePreferences(){
  const {ui,locale}=useUI()
  return <section className="my-4 grid gap-4 sm:grid-cols-2">
    <label>{ui("interface")}
      <select className="block w-full min-h-11 rounded-lg bg-[#0b2015] px-2 text-white" value={locale} onChange={e=>selectInterface(e.target.value)}>
        <option value="auto">Auto</option>
        {interfaceCodes.map((c,i)=><option key={c} value={c}>{languageNames[i]}</option>)}
      </select>
    </label>
    <ReadingPicker/>
  </section>
}
