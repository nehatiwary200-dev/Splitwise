// Run after changing the wording and version in api/classify.js.
// This updates only the client fingerprint. Category changes need a new workbook and app release.
const fs = require('node:fs'), path = require('node:path');
const handler = require('../api/classify.js');
const file = path.join(__dirname, '..', 'index.html');
const source = fs.readFileSync(file,'utf8');
handler({method:'GET'}, {setHeader(){},status(){return this},json(cfg){
 if(!source.includes('LISTS='+JSON.stringify(cfg.fields)+';'))throw Error('Labels changed. Check the workbook, dashboard and tests.');
 if(!/PROMPT_HASH="[a-f0-9]{64}"/.test(source))throw Error('App version field missing.');
 fs.writeFileSync(file,source.replace(/PROMPT_HASH="[a-f0-9]{64}"/,'PROMPT_HASH="'+cfg.prompt_sha256+'"'));
 console.log('Updated',cfg.prompt_version,cfg.prompt_sha256);
}});
