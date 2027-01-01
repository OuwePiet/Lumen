"use client"
import {useEffect,useRef} from "react"
// ProgressiveGrid observer from VIA Ultra VirtualNftGrid.jsx, retaining VIA's existing pagination.
export default function GalleryTail({onMore,remaining}:{onMore:()=>void;remaining:number}){
 const tail=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const el=tail.current;if(!el||remaining<=0)return
  let fired=false
  const more=()=>{if(!fired){fired=true;onMore()}}
  if(typeof IntersectionObserver==="undefined"){
   const check=()=>{if(el.getBoundingClientRect().top<window.innerHeight+600)more()}
   window.addEventListener("scroll",check,true);window.addEventListener("resize",check);check()
   return()=>{window.removeEventListener("scroll",check,true);window.removeEventListener("resize",check)}
  }
  const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))more()},{rootMargin:"600px"})
  io.observe(el);return()=>io.disconnect()
 },[remaining,onMore])
 return remaining>0?<div ref={tail} aria-hidden="true" style={{height:1}}/>:null
}
