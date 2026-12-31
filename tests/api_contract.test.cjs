'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const api=path.resolve(__dirname,'../api/classify.js'),createRequire=require('node:module').createRequire(api),code=fs.readFileSync(api,'utf8');
function setup(omitVersion=false) {
 const env={process:{env:{GEMINI_KEY:'test-only-key',GEMINI_MODEL:'test-fixed-model'}},module:{},require:createRequire,Buffer,AbortSignal};
 env.fetch=async(url,opt)=>{
  assert.match(url,/generativelanguage/);
  const input=JSON.parse(JSON.parse(opt.body).contents[0].parts[0].text);
  const items=input.map(({id})=>({
   id,quote:'sample',other_reason:'',
   ...Object.fromEntries(Object.keys(env.details).map(k=>[k,'Unknown'])),
   topic:'Friends paying back',delay_reason:'None stated',evidence:'Own experience',status:'Unknown',
   group_type:'Unknown',settle_method:'Unknown',role:'Unknown',record_status:'Unknown'
  }));
  return {ok:true,json:async()=>({...(omitVersion?{}:{modelVersion:'test-version'}),candidates:[{content:{parts:[{text:JSON.stringify(items)}]}}]})};
 };
 vm.createContext(env);vm.runInContext(code+'\nthis.details=DETAILS;',env);
 async function call(method,items){
  const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(o){this.body=o;return this}};
  await env.module.exports({method,body:{items},headers:{},socket:{remoteAddress:'127.0.0.1'}},res);
  return res;
 }
 return {call};
}
test('GET exposes model_requested and prompt_sha256 without contacting Gemini',async()=>{
 const {call}=setup();const r=await call('GET');assert.equal(r.statusCode,200);
 assert.equal(r.body.model_requested,'test-fixed-model');assert.match(r.body.prompt_sha256,/^[a-f0-9]{64}$/);
});
test('POST accepts 1 and 5 entries and returns requested fields with mocked Gemini',async()=>{
 for(const n of [1,5]){
  const {call}=setup();const items=Array.from({length:n},(_,i)=>({id:'test-contract-'+i,text:'sample comment'}));
  const r=await call('POST',items);assert.equal(r.statusCode,200);
  for(const k of ['model_requested','prompt_sha256','model_version','processed_at'])assert.ok(r.body.meta[k],k);
  assert.equal(r.body.results.length,n);
  for(const x of r.body.results)for(const k of ['id','topic','delay_reason','evidence','status','quote'])assert.equal(typeof x[k],'string',k);
 }
});
test('Provider model version can be missing; callers must handle null',async()=>{
 const {call}=setup(true);const r=await call('POST',[{id:'test-version-1',text:'sample comment'}]);
 assert.equal(r.statusCode,200);assert.equal(r.body.meta.model_version,null);
});
