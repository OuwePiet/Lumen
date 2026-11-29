const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const source=ts.transpileModule(fs.readFileSync(require('node:path').join(__dirname,'../app/profile/coin/page.tsx'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
function setup(mode,{denied=false,switched=false}={}){
 const calls=[],states=[mode,null,null,'creator','recipient','1.25','0.5','',false],exports={};let i=0;
 const jsx=(type,props)=>({type,props});
 const sdk={identity:{snapshot:async()=>({currentUser:{publicKey:switched?'B':'A'}})},getSingleProfile:async()=>({})};
 for(const name of ['buyCreatorCoin','sellCreatorCoin','transferCreatorCoin'])sdk[name]=async(p,o)=>{calls.push({name,p,o});if(denied)throw Error('denied');return {submittedTransactionResponse:{}}};
 vm.runInNewContext(source,{exports,require:n=>n==='deso-protocol'?sdk:n==='react'?{useState:()=>{const j=i++;return[states[j],v=>states[j]=v]},useRef:v=>({current:v}),useEffect:()=>{}}:n==='react/jsx-runtime'?{jsx,jsxs:jsx}:n==='next/link'?{default:'a'}:n==='lucide-react'?{ShoppingCart:'icon',ArrowLeftRight:'icon',Send:'icon'}:n.includes('use-via-identity-session')?{useViaIdentitySession:()=>({publicKey:'A'})}:n.includes('deso-wallet-read')?{}:(()=>{throw Error(n)})()});
 const tree=exports.default();function find(n){if(!n||typeof n!=='object')return;if(n.type==='form')return n;for(const c of [n.props?.children].flat(Infinity)){const f=find(c);if(f)return f}}
 const form=find(tree);assert.ok(form);return{calls,states,click:()=>form.props.onSubmit({preventDefault(){}})};
}
async function settle(){await new Promise(r=>setImmediate(r))}
for(const [mode,name,amount,min] of [['buy','buyCreatorCoin','DeSoToSellNanos','MinCreatorCoinExpectedNanos'],['sell','sellCreatorCoin','CreatorCoinToSellNanos','MinDeSoExpectedNanos'],['transfer','transferCreatorCoin','CreatorCoinToTransferNanos',null]])test(mode+' delegates to SDK with exact user amounts',async()=>{const s=setup(mode);s.click();s.click();await settle();assert.equal(s.calls.length,1);const c=s.calls[0];assert.equal(c.name,name);assert.equal(c.p[amount],1250000000);assert.equal(c.p.CreatorPublicKeyBase58Check,'creator');assert.equal(c.p[mode==='transfer'?'SenderPublicKeyBase58Check':'UpdaterPublicKeyBase58Check'],'A');if(min)assert.equal(c.p[min],500000000);else assert.equal(c.p.ReceiverUsernameOrPublicKeyBase58Check,'recipient');assert.notEqual(c.o.checkPermissions,false);assert.notEqual(c.o.broadcast,false);assert.equal(c.p.TransactionFees.length,0)});
test('SDK rejection never retries automatically',async()=>{const s=setup('buy',{denied:true});s.click();await settle();assert.equal(s.calls.length,1);assert.match(s.states[7],/Not confirmed/)});
test('changed account before SDK invocation never submits',async()=>{const s=setup('sell',{switched:true});s.click();await settle();assert.equal(s.calls.length,0)});
