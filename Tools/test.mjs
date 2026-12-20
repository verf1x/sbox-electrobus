import assert from 'node:assert/strict'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const read = f => fs.readFileSync(f, 'utf8')
const json = f => JSON.parse(read(f))
const version = read('VERSION').trim()
assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
const project = json('electrobus.sbproj')
assert.equal(project.Metadata.ParentPackage, 'facepunch.sandbox')
assert.equal(project.Resources, read('Workshop/ResourceFiles.txt').trim().replaceAll('\r',''))
assert(!project.Metadata.WorkshopId)
const asset = path => assert(fs.statSync('Assets/'+path).size > 0, path)
const entity = json('Assets/entity/electrobus.sent')
const root = json('Assets/'+entity.Prefab.Path).RootObject
assert(root.Components.some(c=>c.__type==='ElectrobusDrive'))
const chairs = root.Children.filter(x=>x.Components?.some(c=>c.__type==='Sandbox.BaseChair'))
assert.equal(chairs.length,34)
assert.equal(chairs.filter(c=>c.Name==='Driver chair').length,1)
assert.equal(new Set(chairs.map(c=>c.Position)).size,34)
assert.equal(root.Children.filter(x=>/^Door[012]_-?1$/.test(x.Name)).length,6)
const prop = json('Assets/spawnlists/eb6282.spawn').Items[0].Ident
assert.equal(prop, 'prop:eb6282/electrobus_6282.vmdl')
asset(prop.slice(5))
asset(project.Metadata.StartupScene)
for(const [,model] of JSON.stringify(root).matchAll(/"(eb6282\/[^"]+\.vmdl)"/g)) asset(model)
const lang = json('Assets/entity/eb6282.lang')
for (const [k,v] of Object.entries(lang)) if(k!=='@prefix') assert(v.en?.trim() && v.ru?.trim(),k)
for(const f of fs.readdirSync('Assets/entity').filter(x=>/\.(csx|sent|prefab)$/.test(x))){
 for(const [,key] of read('Assets/entity/'+f).matchAll(/#eb6282\.(\w+)/g)) assert(lang[key],key)
}
console.log('Version',version,'• prefab, seats, prop and strings OK')
if(process.argv.includes('--rebuild')){
 const dir='Assets/eb6282'
 const files=fs.readdirSync(dir).filter(f=>!f.endsWith('.meta'))
 const output=fs.mkdtempSync('rebuild-')
 // Run the generators in a disposable directory, leaving the checkout untouched.
 try {
  fs.mkdirSync(output+'/Assets')
  fs.mkdirSync(output+'/Tools')
  for(const name of ['convert.mjs','hud.mjs','sound.cjs']){
   execFileSync(process.execPath,['../Tools/'+name,'../Assets/electrobus/source/bus.glb'],{cwd:output})
  }
  assert.deepEqual(fs.readdirSync(output+'/'+dir).sort(),files.sort())
  for(const f of files){
   if(/\.(png|wav)$/.test(f)) assert(fs.statSync(output+'/'+dir+'/'+f).size>100,f)
   else assert(fs.readFileSync(output+'/'+dir+'/'+f).equals(fs.readFileSync(dir+'/'+f)),f)
  }
  console.log(files.length,'generated assets OK')
 }finally{fs.rmSync(output,{recursive:true,force:true})}
}

