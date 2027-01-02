const regions:Record<string,string> = {"nl":"nl","en":"gb","fr":"fr","es":"es","zh":"cn","hi":"in","ar":"sa","de":"de","pt":"pt","it":"it","ja":"jp","ko":"kr","ru":"ru","tr":"tr","pl":"pl","uk":"ua","vi":"vn","id":"id","ms":"my","th":"th","ta":"in","te":"in","bn":"bd","mr":"in","gu":"in","kn":"in","ml":"in","pa":"in","af":"za","sq":"al","am":"et","hy":"am","az":"az","eu":"es","be":"by","bs":"ba","bg":"bg","ca":"es","ceb":"ph","hr":"hr","cs":"cz","da":"dk","et":"ee","fi":"fi","gl":"es","ka":"ge","el":"gr","he":"il","hu":"hu","is":"is","ga":"ie","lv":"lv","lt":"lt","mk":"mk","mt":"mt","no":"no","ro":"ro","sr":"rs","sk":"sk","sl":"si","sv":"se","cy":"gb-wls","fa":"ir","ur":"pk","sw":"tz","zu":"za","yo":"ng","ha":"ng","ig":"ng","so":"so","ne":"np","si":"lk","km":"kh","lo":"la","my":"mm","mn":"mn","kk":"kz","uz":"uz","ps":"af","sd":"pk","or":"in","as":"in","sa":"in","fil":"ph","jv":"id","su":"id","mg":"mg","ny":"mw","rw":"rw","sn":"zw","st":"ls","xh":"za","eo":"esperanto","la":"va","lb":"lu","fy":"nl","gd":"gb-sct","ht":"ht","haw":"us","mi":"nz"}
export default function LanguageFlag({code}:{code:string}){
  const region=regions[code]
  if(!region)return null
  const extension=["nl","gb","fr","es","cn","in","esperanto"].includes(region)?"svg":"png"
  return <img src={"/flags/"+region+"."+extension} width={22} height={15} alt="" aria-hidden="true"
    style={{width:22,height:15,objectFit:"cover",borderRadius:2,flexShrink:0}}/>
}
