const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const vm = require('node:vm')

function app(storage,settingsOnly=false) {
  const localStorage = {getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
  const context = vm.createContext({localStorage,window:{localStorage,dispatchEvent(){}},navigator:{languages:['nl-NL']},CustomEvent:class {},Event:class {}})
  function load(name, deps = {}) {
    const source = fs.readFileSync('app/'+name+'.ts','utf8')
    const code = ts.transpile(source,{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2020})
    const exports = {}
    vm.runInContext('(function(exports,require){'+code+'\n})',context)(exports,n=>deps[n])
    return exports
  }
  if(settingsOnly)return load('via-local-settings')
  return load('via-ui',{'./via-local-settings':load('via-local-settings'),react:{useSyncExternalStore:(s,get)=>get()},'./via-ui-labels.json':require('../app/via-ui-labels.json')})
}
test('14 interface choices survive reload and Auto restores the browser language',()=>{
  const storage=new Map()
  const ui=app(storage)
  assert.equal(new Set(ui.interfaceCodes).size,14)
  const headings=new Set()
  for(const code of ui.interfaceCodes){
    ui.selectInterface(code)
    const fresh=app(storage)
    assert.equal(fresh.interfaceCode(),code)
    assert.equal(fresh.targetCode(),code)
    headings.add(fresh.useUI().ui('intro'))
  }
  assert.equal(headings.size,14)
  ui.selectInterface('auto')
  assert.equal(app(storage).interfaceCode(),'nl')
})
test('100 reading choices leave the interface unchanged',()=>{
  const ui=app(new Map())
  ui.selectInterface('fr')
  assert.equal(new Set(ui.readingCodes).size,100)
  for(const code of ui.readingCodes){
    ui.chooseReading(code)
    assert.equal(ui.targetCode(),code)
    assert.equal(ui.interfaceCode(),'fr')
  }
  ui.chooseReading('')
  assert.equal(ui.targetCode(),'fr')
})

test('all publication languages persist independently of interface and reading preferences',()=>{
  const storage=new Map()
  const ui=app(storage)
  ui.selectInterface('fr')
  ui.chooseReading('de')
  const settings=app(storage,true)
  assert.equal(new Set(settings.PUBLICATION_LANGUAGES).size,14)
  for(const defaultLanguage of settings.PUBLICATION_LANGUAGES){
    settings.saveViaLocalSettings({defaultLanguage})
    const saved=app(storage,true).readViaLocalSettings()
    assert.equal(saved.defaultLanguage,defaultLanguage)
    assert.equal(saved.interfaceLanguage,'French')
    assert.equal(ui.targetCode(),'de')
  }
})
