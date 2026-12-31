// Offline tests. No call to a real provider. Artificial tokens only for classification tests.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypt=require('node:crypto');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),json=f=>JSON.parse(read(f));
const html=read('index.html'),app=html.split('<script id="app-code">')[1].split('</script>')[0],meta=json('data/research-meta.json'),items=json('data/items.json');
const originalReq=require('node:module').createRequire(path.resolve(__dirname,'../api/classify.js'));
const getBody=(obj,status=200)=>({ok:status===200,status,json:async()=>obj,text:async()=>JSON.stringify(obj),headers:{get:()=>null}});
const artificial=(n=1)=>Array.from({length:n},(_,i)=>({id:'unit-'+i,text:'token '+i}));
function mockApi(env={},fetch=async()=>{throw Error('unexpected network call')}){
 const c={process:{env},module:{},require:originalReq,fetch,Buffer,AbortSignal};vm.createContext(c);
 vm.runInContext(read('api/classify.js')+'\nthis.s=LISTS;this.fields=DETAILS;this.cleanFn=clean;',c);
 return {c,async send(list,headers={},evaluation=false){
  const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(o){this.body=o}};
  await c.module.exports({method:list?'POST':'GET',body:{items:list,evaluation},headers},res);return res
 }};
}
const {c}=mockApi();
const fakeLabel=(id='unit-0',values={})=>({id,...Object.fromEntries(Object.entries(c.s).map(([k,v])=>[k,v.includes('Unknown')?'Unknown':v[0]])),...Object.fromEntries(Object.keys(c.fields).map(k=>[k,'Unknown'])),topic:'Friends paying back',quote:'token',quote_ok:true,other_reason:'',delay_reason:'None stated',...values});
async function page(storage=new Map()){
 const dom={};for(const [,id] of html.split('<script id="app-code">')[0].matchAll(/ id="([^"]+)"/g)){
  assert.ok(!dom[id],'duplicate id '+id);dom[id]={id,value:'',hidden:id==='explore',disabled:false,style:{},dataset:{},classList:{toggle(){}},addEventListener(k,fn){this[k]=fn}};
 }
 for(const [id,v] of Object.entries({'cross-by':'source','batch-size':'10','request-cap':'1','test-kind':'Tuning',subset:'all'}))dom[id].value=v;
 const result=await mockApi().send(),cfg=result.body;
 const waits=[],sent=[],env={TextEncoder,TextDecoder,Blob,DecompressionStream,crypto:crypt.webcrypto,console,clearTimeout,
  setTimeout(fn,delay){waits.push(delay);fn()},document:{getElementById(id){assert.ok(dom[id],'unknown id '+id);return dom[id]},querySelector(){return {addEventListener(){}}},querySelectorAll(){return []}},
  localStorage:{getItem(k){return storage.get(k)||null},setItem(k,s){storage.set(k,s)}},
  fetch:async(url,opt)=>{
   if(url.startsWith('data/')){const raw=read(url);return {ok:true,json:async()=>JSON.parse(raw),text:async()=>raw}}
   assert.equal(url,'/api/classify');if(opt.method==='GET')return getBody(cfg);
   const j=JSON.parse(opt.body);assert.ok(j.items.every(x=>x.id.startsWith('unit-')),'only test fixtures may reach mock classification');
   sent.push(j);if(env.quota)return getBody({error:'Quota limit'},429);
   return getBody({meta:{...cfg,model_version:'test-only'},results:j.items.map(x=>fakeLabel(x.id))});
  }
 };
 vm.createContext(env);const run=s=>vm.runInContext(s,env);
 await run(app);assert.equal(run('ready'),true,dom['overview-status'].textContent);
 return {dom,env,run,storage,sent,waits,cfg};
}
test('Actual dataset, review dates, held-out samples and no invented results',async()=>{
 const {run,dom,sent}=await page();
 assert.deepEqual([items.length,run('audit.distinct'),run('audit.repeated.size'),run('audit.reserve.size'),run('audit.short.size'),run('eligible.length')],[2400,2306,134,40,285,2266]);
 assert.equal(run('eligible.some(x=>audit.blocked.has(norm(x.text)))'),false);
 assert.equal(Object.keys(meta.review_dates).length,2383);assert.equal(items.filter(x=>['Google Play','App Store'].includes(x.source)).length,2338);
 assert.equal(dom['stat-total'].textContent,'2,400');assert.equal(sent.length,0);
 if(!json('data/results.json').length){assert.equal(run('records.size'),0);assert.match(dom['overview-status'].textContent,/No classifications/);assert.equal((dom.journey.innerHTML.match(/Unknown/g)||[]).length,5)}
 await dom['plan-run'].onclick();assert.equal(sent.length,0);if(!run('records.size'))assert.match(dom['run-status'].textContent,/227 requests/);
 run("renderExplore()");assert.equal((dom['explore-table'].innerHTML.match(/class="sep"/g)||[]).length,20);
});
test('A repeated copy of a reserved text cannot slip into the research run',async()=>{
 const {env}=await page();const a=env.prepare([{id:'a',text:'Unit   token '},{id:'b',text:' unit TOKEN'},{id:'c',text:'OK'}],['b']);
 assert.equal(a.reserve.size,2);assert.equal(a.eligible.join(),'c');
});
test('Hidden test text blocked in lab and in normal API requests before provider access',async()=>{
 const {dom,run,sent}=await page();
 assert.equal(items.filter(x=>x.text===null&&x.exact&&x.match).length,40);
 assert.ok(items.filter(x=>meta.reserved.includes(x.id)).every(x=>x.text===null));
 await run("digest('token 0').then(t=>holdoutHashes.add(t))");dom.try.value='TOKEN     0';await dom.analyse.onclick();
 assert.equal(sent.length,0);assert.match(dom['try-status'].textContent,/Reserved/);
 const x=items.find(a=>a.id===meta.reserved[0]);const a=mockApi();
 assert.equal((await a.send([{id:x.id,text:'token 0'}])).statusCode,400);
 assert.equal((await a.send(artificial(5),{},true)).statusCode,400)
});
test('Missing configuration, batching limits and incorrect owner credentials fail clearly',async()=>{
 const a=mockApi(),b=mockApi({GEMINI_KEY:'mock',VERCEL:'1',RUN_CODE:'owner'});
 assert.match((await a.send(artificial())).body.error,/GEMINI_KEY/);
 assert.match((await a.send(artificial(),{'x-run-code':'wrong'})).body.error,/RUN_CODE/);
 assert.match((await b.send(artificial())).body.error,/UPSTASH_REDIS/);
 assert.equal((await b.send(artificial(6))).statusCode,401);
 assert.equal((await b.send(artificial(),{'x-run-code':'wrong'})).statusCode,401);
 assert.equal((await b.send(artificial(11))).statusCode,400);
 assert.equal((await b.send(artificial(2).fill({id:'a',text:'token'}))).statusCode,400);
 assert.equal((await b.send(artificial(10),{'x-run-code':'owner'})).statusCode,503)
});
test('Upstash and provider quota errors stop requests',async()=>{
 const creds={GEMINI_KEY:'mock',VERCEL:'1',UPSTASH_REDIS_REST_URL:'redis-mock',UPSTASH_REDIS_REST_TOKEN:'mock'};
 let calls=0;
 const a=mockApi(creds,async url=>{calls++;assert.equal(url,'redis-mock');return getBody({result:[6,6]})});
 assert.equal((await a.send(artificial())).statusCode,429);assert.equal(calls,1);
 const b=mockApi(creds,async url=>url==='redis-mock'?getBody({result:[1,1]}):getBody({},429));
 const r=await b.send(artificial());assert.equal(r.statusCode,429);assert.match(r.body.error,/Gemini quota/)
});
test('Provider request separates untrusted input from prompt. Duplicate replies fail',async()=>{
 let body;
 const a=mockApi({GEMINI_KEY:'mock'},async(url,opts)=>{body=JSON.parse(opts.body);return getBody({modelVersion:'unit',candidates:[{content:{parts:[{text:JSON.stringify([fakeLabel(),fakeLabel(),fakeLabel('unit-1')])}]}}]})});
 const x=artificial(2);x[0].text='token-test-instruction';x[0].human='secret-human-label';const r=await a.send(x);
 assert.equal(r.statusCode,200);assert.equal(r.body.results[0].error,true);assert.equal(r.body.results[1].quote_ok,true);
 assert.ok(!JSON.stringify(body).includes('secret-human-label'));assert.ok(!JSON.stringify(body.systemInstruction).includes('token-test-instruction'));
 assert.equal(body.generationConfig.responseSchema.items.required.length,22);assert.equal(r.body.meta.model_version,'unit')
});
test('Evidence checks distinguish unverified timing from a missed deadline, skip unrelated topics',async()=>{
 const x=artificial()[0],v={delay_reason:'Forgot or put off',status:'Settled late',record_status:'Paid but not recorded',amount:'absent'};
 const clean=(updates)=>c.cleanFn(fakeLabel(x.id,{...v,...updates}),x,{});
 assert.equal(clean({}).status,'Unknown');assert.equal(clean({}).record_status,'Unknown');assert.equal(clean({}).amount,'Unknown');
 assert.equal(clean({quote:'absent'}).error,true);assert.equal(clean({delay_reason:'Other or new reason'}).error,true);
 for(const topic of ['Praise only','Price or limits or ads','Too vague to tell','Other app issues'])assert.equal(clean({topic}).delay_reason,'None stated');
 const {run,dom,env}=await page();env.rows=[{...x,...clean({timing_quote:'token'}),source:'Google Play',stars:2},
 {text:'token',...clean({status:'Settled quickly',timing_quote:'token',record_quote:'token',delay_reason:'Paid but not recorded'}),id:'unit-1',source:'App Store',stars:4}];
 run('records=new Map(rows.map(x=>[x.id,x]));render()');
 assert.equal(dom['stat-why'].textContent,'1');assert.equal(dom['stat-own'].textContent,'2');
 assert.match(dom['opportunity-grid'].innerHTML,/Paid but not recorded/);assert.match(dom['opportunity-grid'].innerHTML,/1 \/ 2/);
 assert.equal(run('late(rows[1])'),false);assert.equal(run('gap(rows[1])'),true);
 assert.ok(dom['cross-table'].innerHTML.includes('50.0%'));assert.ok(dom['rating-table'].innerHTML.includes('100.0%'));
 assert.equal(run("esc('<b>')"),'&lt;b&gt;')
});
test('Test tab checks reject switched IDs, missing source and changed text',async()=>{
 const {env,run}=await page(),x=artificial(20).map(x=>({...x,source:'test'}));
 env.fixtures=x;run('byID=new Map(fixtures.map(x=>[x.id,x]))');env.meta2=meta;
 const a=[['id','text','source','your_topic','your_delay_reason','your_evidence','your_status'],...x.map(y=>[y.id,y.text,y.source,'','','',''])];
 await assert.rejects(env.verifyTab(a,'Blind'),/reserved/);
 a[1][2]='';await assert.rejects(env.verifyTab(a,'Tuning'),/matching/);a[1][2]='test';a[1][1]='wrong';await assert.rejects(env.verifyTab(a,'Blind'),/matching/);
 assert.equal(env.csv('id,text\n1,"a,b"')[1][1],'a,b');
});
test('Blind simulation uses only synthetic fixtures. Four batches, no hand answers sent, one completed run',async()=>{
 const {env,run,dom,sent,waits,cfg}=await page();env.fixtures=artificial(20).map(x=>({...x,your_topic:'Friends paying back',your_delay_reason:'None stated',your_evidence:'Own experience',your_status:'Unknown'}));
 run("checked={kind:'Blind',a:fixtures}");await dom.validate.onclick();assert.equal(sent.length,0);
 dom.frozen.checked=true;dom['label-origin'].value='AI-assisted review';await dom.validate.onclick();assert.equal(sent.length,0);
 dom['label-origin'].value='Independent human labels';await dom.validate.onclick();
 assert.equal(sent.length,0);
 cfg.model_requested='test-fixed';
 run("checked={kind:'Tuning',a:fixtures}");await dom.validate.onclick();await dom['freeze-engine'].onclick();
 assert.ok(run("read('freeze',null)"));
 sent.length=0;waits.length=0;
 run("checked={kind:'Blind',a:fixtures}");
 cfg.model_requested='test-different';await dom.validate.onclick();assert.equal(sent.length,0);
 cfg.model_requested='test-fixed';await dom.validate.onclick();
 assert.deepEqual(sent.map(j=>j.items.length),[5,5,5,5]);assert.deepEqual(waits,[13000,13000,13000]);assert.ok(sent.every(j=>j.evaluation&&Object.keys(j.items[0]).join()==='id,text'));
 assert.equal(run('report.rows.length'),20);assert.equal(run('report.scores[0].correct'),20);
 await dom.validate.onclick();assert.equal(sent.length,4);
 assert.equal(run("score([{human:{status:'Unknown'},engine:null}])[3].invalid"),1);
 assert.equal(run("score([{human:{status:'Unknown'},engine:null}])[3].correct"),0);
});
test('Owner cap, resume and quota failure use synthetic comments only',async()=>{
 const {env,run,dom,sent}=await page();env.fixtures=artificial(14);run("eligible=fixtures;records=new Map();failures={};runStamp=''");
 await dom['plan-run'].onclick();await dom.run.onclick();assert.equal(sent.length,0);
 dom.code.value='unit-test';await dom.run.onclick();assert.equal(sent.length,1);
 assert.equal(run('records.size'),10);assert.equal(run('savedResults().length'),10);
 await dom['plan-run'].onclick();env.quota=true;await dom.run.onclick();
 assert.equal(sent[1].items.length,4);assert.equal(run('Object.keys(failures).length'),4);
 assert.equal(sent.length,2);env.quota=false;await dom['plan-run'].onclick();await dom.run.onclick();
 assert.equal(run('records.size'),14);assert.equal(run('Object.keys(failures).length'),0);
 assert.equal(run("checkResult({...records.get('unit-0'),text:'changed'},fixtures[0])"),false);
});
test('Source counts, holdouts and evidence export reconcile without any AI calls',async()=>{
 const {run,env,dom,sent}=await page();
 assert.equal(run("coverageRows([]).at(-1).slice(0,5).join(',')"),'All,2400,2306,40,2266');
 assert.ok(items.every(x=>x.text===null||x.text.length<=3000));
 const blocked=new Set(items.filter(x=>x.text===null).map(x=>x.match));
 assert.equal(blocked.size,40);
 const fp=s=>crypt.createHash('sha256').update(s.trim().replace(/\s+/g,' ').toLowerCase()).digest('hex');
 assert.ok(items.filter(x=>x.text!==null).every(x=>!blocked.has(fp(x.text))));
 run("download=(filename,value)=>{globalThis.downloaded={filename,value}}");
 dom['evidence-export'].onclick();
 assert.equal(env.downloaded.value.counts.rows.at(-1)[4],2266);
 assert.equal(sent.length,0);assert.ok(!Object.hasOwn(env.downloaded.value,'key'));
});
test('An AI review cannot be substituted for the private scoring workbook',async()=>{
 const {dom,sent}=await page();
 dom['csv-file'].files=[{name:'Splitwise_Blind_Review.xlsx',size:100}];await dom['audit-file'].onclick();
 assert.equal(dom.validate.disabled,true);assert.match(dom['audit-status'].textContent,/separate from independent labels/);
 assert.equal(sent.length,0);
});
test('An interrupted synthetic comparison resumes at the next incomplete batch',async()=>{
 const {env,run,dom,sent}=await page();env.fixtures=artificial(20).map(x=>({...x,your_topic:'Friends paying back',your_delay_reason:'None stated',your_evidence:'Own experience',your_status:'Unknown'}));
 run("checked={kind:'Tuning',a:fixtures}");dom['label-origin'].value='Independent human labels';
 const initial=env.fetch;env.fetch=async(url,opt)=>{if(opt?.method==='POST'&&sent.length===1)env.quota=true;return initial(url,opt)};
 await dom.validate.onclick();assert.equal(run("read('tuning-partial',null).rows.length"),5);assert.equal(sent.length,2);
 env.fetch=initial;env.quota=false;await dom.validate.onclick();assert.equal(sent.length,5);
 assert.equal(sent[2].items[0].id,'unit-5');assert.equal(run('report.rows.length'),20);
 assert.equal(run("read('tuning-partial',null)"),null)
});
test('A stale cache cannot reattach results to a different comment or prompt',async()=>{
 const {run,env}=await page();env.fixtures=artificial(2);
 run("eligible=fixtures;records=new Map();failures={};runStamp=''");
 env.entry={...artificial()[0],...fakeLabel(),meta:{dataset:meta.dataset,prompt_sha256:'old-prompt',model_requested:'test'}};
 assert.equal(run('checkResult(entry,fixtures[0])'),false);
 run('entry.meta.prompt_sha256=PROMPT_HASH');assert.equal(run('checkResult(entry,fixtures[0])'),true);
 run("entry.meta.dataset='replaced'");assert.equal(run('checkResult(entry,fixtures[0])'),false);
});

test('Assisted workbook cannot be used as independent evidence. Empty Tuning cannot freeze',async()=>{
 const {run,dom,sent}=await page();
 await dom['freeze-engine'].onclick();assert.equal(run("read('freeze',null)"),null);
 run("checked={kind:'Blind',a:[],assisted:true}");dom.frozen.checked=true;
 dom['label-origin'].value='Independent human labels';await dom.validate.onclick();
 assert.match(dom['validation-status'].textContent,/assisted/);assert.equal(sent.length,0);
});

test('Fresh set outside Input, reserved text protected and retired evaluation isolated',async()=>{
 const {run,dom,env,sent}=await page(),api=mockApi();
 assert.equal(meta.externalBlind.length,20);
 assert.equal(meta.retiredBlind.length,20);
 assert.equal(run('holdoutHashes.size'),40+new Set([...meta.previousBlind,...meta.externalBlind,...meta.externalTuning].map(x=>x.match)).size);
 const ids=new Set(items.map(x=>x.id));
 const hashes=new Set(items.map(x=>x.match||crypt.createHash('sha256').update(x.text.trim().replace(/\s+/g,' ').toLowerCase()).digest('hex')));
 for(const x of meta.externalBlind){
  assert.ok(!ids.has(x.id)&&!hashes.has(x.match)&&x.text===null);
  assert.deepEqual(Object.keys(x).sort(),['exact','id','match','source','text']);
  assert.equal((await api.send([{id:x.id,text:'token'}])).statusCode,400);
  assert.equal((await api.send([{id:x.id,text:'token'}],{},true)).statusCode,400);
 }
 for(const id of meta.retiredBlind){
  assert.equal((await api.send([{id,text:'token'}],{},true)).statusCode,400);
 }
 const old=[['id','source','text','your_topic','your_delay_reason','your_evidence','your_status'],[meta.retiredBlind[0],'test','token','','','','']];
 await assert.rejects(env.verifyTab(old,'Blind'),/retired/);
 run("localStorage.setItem(prefix+'blind-report','{}');localStorage.setItem(prefix+'blind-done','true');localStorage.setItem(prefix+'freeze','{}')");
 assert.equal(run("read('blind-done',false)"),false);assert.equal(run("read('freeze',null)"),null);
 run('download=(filename,value)=>{globalThis.downloaded=value}');dom['evidence-export'].onclick();
 assert.equal(env.downloaded.review.length,0);assert.equal(env.downloaded.blind_design.set,meta.sets.Blind);
 assert.equal(sent.length,0);
});

test('Opening, empty results and nine insufficient-evidence cards need no provider calls',async()=>{
 const {run,dom,sent}=await page();
 assert.match(html,/Why do shared expenses stay open\?/);
 assert.equal((html.split('id="opening"')[1].split('</section>')[0].match(/<button/g)||[]).length,1);
 run("records.clear();render()");
 assert.equal((dom['answer-grid'].innerHTML.match(/data-answer="/g)||[]).length,9);
 assert.equal((dom['answer-grid'].innerHTML.match(/Not enough evidence/g)||[]).length,9);
 assert.equal(dom['answer-grid'].innerHTML.includes('<blockquote>'),false);
 assert.equal(sent.length,0);
 assert.match(dom['confidence-rule'].textContent,/12 distinct comments from 3 sources/);
});
test('Sample is reproducible across order changes, 300 distinct rows, all sources, no tests',async()=>{
 const {run,env,dom}=await page(),manifest=run('sampleMetadata()');
 assert.equal(manifest.n,300);
 assert.equal(crypt.createHash('sha256').update(manifest.ids.join('\n')).digest('hex'),'fe752b1a4d784065dc2533726e1be9892e3fd3aedc072f8a7bf45e4c2ab9499d');
 assert.equal(run('new Set(sample.map(x=>norm(x.text))).size'),300);
 assert.equal(run('sample.every(x=>x.text&&!audit.reserve.has(x.id)&&audit.first.get(x.id)===x.id)'),true);
 assert.equal(run('drawSample(eligible.slice().reverse()).map(x=>x.id).join()===sampleMetadata().ids.join()'),true);
 assert.ok(run('drawSample(eligible,300,99).map(x=>x.id).join()!==sampleMetadata().ids.join()'));
 assert.equal(manifest.source_mix.length,6);
 assert.equal(manifest.source_mix.reduce((n,[,v])=>n+v,0),300);
 assert.equal(run('drawSample(eligible.slice(0,3)).length'),3);
 dom['run-scope'].value='sample';dom['run-scope'].onchange();
 run('records.clear()');await dom['plan-run'].onclick();
 assert.equal(run('plan.pending.every(x=>sampleIDs.has(x.id))'),true);
 assert.equal(run('plan.pending.length'),300);
 dom['run-scope'].value='all';dom['run-scope'].onchange();
 assert.equal(run('plan'),null);
});
test('Partial saved output, failed call and safe recovery only count accepted records',async()=>{
 const {run,env,dom,sent}=await page();
 env.fakePool=artificial(12).map(r=>({...r,source:'test',stars:null}));
 env.local=[{...env.fakePool[0],...fakeLabel('unit-0',{evidence:'Own experience',checks:'token',quote:'token'}),meta:{model_requested:'test-fixed',model_version:'unit'}}];
 run("eligible=fakePool;sample=fakePool;sampleIDs=new Set(fakePool.map(x=>x.id));byID=new Map(fakePool.map(x=>[x.id,x]));audit=prepare(fakePool,[]);items=fakePool;sources=['test'];local[0].meta.dataset=DATASET;local[0].meta.prompt_sha256=PROMPT_HASH;loadResults(local.concat([{...local[0],id:'unit-1',text:'altered'}]),[]);render()");
 assert.match(dom['answer-status'].textContent,/Partial results · 1 \/ 12/);
 assert.match(dom['answer-grid'].innerHTML,/unit-0/);assert.equal(run('ignored'),1);
 assert.equal(run('buildAnswers([...records.values()])[5].used.length'),1);
 assert.equal(sent.length,0);
 dom['run-scope'].value='sample';dom.code.value='unit-test';
 run("runStamp='';records.clear()");env.quota=true;
 await dom['plan-run'].onclick();await dom.run.onclick();
 assert.match(dom['run-status'].textContent,/Quota limit/);
 assert.equal(run('records.size'),0);assert.equal(run('Object.keys(failures).length'),10);
 env.quota=false;await dom['plan-run'].onclick();await dom.run.onclick();
 assert.equal(run('records.size'),10);assert.equal(run('Object.keys(failures).length'),0);
 assert.equal(run('savedResults().length'),10);assert.match(dom['answer-status'].textContent,/Partial results · 10 \/ 12/);
});
test('Cards require exact evidence and handle untrusted text, comparisons, common wording and missing fields',async()=>{
 const {env,run,dom}=await page();
 env.factsRows=artificial(12).map(({id},i)=>{
  const size=i%2?'3 friends':'6 friends',amt=i%2?'share ₹300':'share ₹90',group=i%2?'Friends':'Trip';
  const comment='token '+i+' <b>unsanitised</b> I paid first by UPI. '+size+' trip '+amt+' sample-A sample-B sample-C sample-D sample-E sample-F sample-G sample-H';
  return {id,text:comment,source:'source-'+i%3,...fakeLabel(id,{evidence:'Own experience',checks:'<b>unsanitised</b>',group_type:group,group_size:size,amount:amt,role:'Paid first',settle_method:'UPI',record_status:'Recorded',record_quote:'sample-B',timing_quote:'sample-A',status:i%2?'Settled late':'Settled quickly',fast_reason:i%2?'Unknown':'sample-D',delay_reason:i%2?'Cannot pay yet':'None stated',quote:'sample-C',add_reason:'sample-E',expected_next:'sample-F',conversation:'sample-G',last_payer:'sample-H',unmet_need:'sample-B'})}
 });
 const cards=run('buildAnswers(factsRows)');
 assert.equal(cards.length,9);assert.equal(cards[0].used.length,12);
 assert.equal(cards[2].parts[0].entries.length,6);assert.equal(cards[2].parts[1].entries.length,6);
 assert.equal(cards[2].level,2);assert.equal(cards[5].level,3);
 assert.equal(cards[7].level,2);
 assert.equal(cards[7].parts[2].breakdown.length,2);
 assert.equal(cards[8].used.length,12);
 assert.equal(run('buildAnswers(factsRows.slice(0,1))[8].used.length'),0);
 assert.equal(run('buildAnswers(factsRows.map(x=>({...x,source:"one"})))[5].level'),1);
 assert.equal(run('buildAnswers(factsRows.map(x=>({...x,checks:"made up"})))[5].used.length'),0);
 assert.equal(run('buildAnswers(factsRows.map(x=>({...x,topic:"Praise only"})))[5].base.length'),0);
 const view=run('buildAnswers(factsRows).map(renderAnswerCard).join("")');
 assert.ok(view.includes('&lt;b&gt;unsanitised&lt;/b&gt;'));assert.ok(!view.includes('<b>unsanitised</b>'));
 assert.match(view,/source-0 4 \/ 4/);
 assert.equal(run('numericSize("two to four")'),"");assert.equal(run('moneyBand("₹500")'),"");
 assert.equal(run('moneyBand("share ₹500")'),'Share · ₹200–999');
 assert.equal(run('moneyBand("total bill ₹1,200")'),'Bill · ₹1,000–4,999');
 assert.equal(run('moneyBand("share ₹20 to ₹40")'),'');
 assert.equal(run('moneyBand("share $99")'),'');
});
test('A late record by itself never supplies a missed payment or a seven-day cause',async()=>{
 const {env,run}=await page();
 env.gapOnly={...fakeLabel('unit-0',{evidence:'Own experience',status:'Settled late',delay_reason:'Paid but not recorded',timing_quote:'token',record_quote:'token',record_status:'Paid but not recorded'}),text:'token',source:'unit'};
 assert.equal(run('late(gapOnly)'),false);assert.equal(run('gap(gapOnly)'),true);
 assert.equal(run('paymentSafe(gapOnly).status'),'Unknown');
 assert.equal(run('buildAnswers([gapOnly])[2].used.length'),0);
 assert.equal(run('buildAnswers([gapOnly])[3].used.length'),1);
 assert.equal(run('buildAnswers([gapOnly])[7].base.length'),0);
});

test('v5.2 protects new Blind IDs and uses former BR items only in practice Tuning',async()=>{
 const {run,env}=await page(), api=mockApi();
 assert.equal(meta.previousBlind.length,20);
 assert.deepEqual(meta.externalBlind.map(x=>x.id),Array.from({length:20},(_,i)=>'F'+String(i+1).padStart(2,'0')));
 assert.equal(meta.externalBlind.filter(x=>x.source==='Reddit').length,20);
 assert.deepEqual(meta.externalTuning.map(x=>x.id),Array.from({length:20},(_,i)=>'BR'+String(i+1).padStart(2,'0')));
 assert.equal(meta.externalTuning.filter(x=>x.source==='Reddit').length,17);
 assert.equal(meta.externalTuning.filter(x=>x.source==='Blog').length,3);
 for(const x of meta.previousBlind){
  assert.equal(x.text,null);
  assert.ok(run('holdoutHashes.has('+JSON.stringify(x.match)+')'));
  assert.equal((await api.send([{id:x.id,text:'token'}],{},true)).statusCode,400);
  assert.equal((await api.send([{id:x.id,text:'token'}])).statusCode,400);
 }
 const rows=[['id','source','text','your_topic','your_delay_reason','your_evidence','your_status'],['BX01','Reddit','token','','','','']];
 await assert.rejects(env.verifyTab(rows,'Blind'),/retired/);
 run("localStorage.setItem(prefix+'bx42-blind-done','true');localStorage.setItem(prefix+'bx42-freeze','{}')");
 assert.equal(run("read('blind-done',false)"),false);
 assert.equal(run("read('freeze',null)"),null);
});

test('Payment reasons, recording gaps, missing evidence and known timing are separate',async()=>{
 const {env}=await page();
 const pairs=[['Forgot or put off','Still open'],['None stated','Settled late'],['Paid but not recorded','Unknown'],['Refused or ignored','Open past day 7']].map(([delay_reason,status],i)=>({human:{delay_reason,status},engine:i===3?null:{delay_reason:'None stated',status}}));
 assert.deepEqual(Array.from(env.coverage(pairs),x=>[x.matched,x.total]),[[0,2],[0,1],[1,1],[1,2]]);
 assert.ok(env.coverage([]).every(x=>x.total===0));
});
test('Isolate older comparisons. Only Tuning accepts draft fields',async()=>{
 const {env,run}=await page();
 run("localStorage.setItem(prefix+'br51-blind-done','true')");
 assert.equal(run("read('blind-done',false)"),false);
 const mock=[['id','source','text','draft_topic','draft_delay_reason','draft_evidence','draft_status'],['sample','test','word','x','y','z','p']];
 assert.equal(env.asObjects(mock,'Tuning')[0].your_topic,'x');
 assert.throws(()=>env.asObjects(mock,'Blind'),/headers/);
 await assert.rejects(env.verifyTab([mock[0].map(k=>k.replace('draft_','your_')),['BR01','test','word','','','','']],'Blind'),/retired/);
});
