import test from 'node:test';import assert from 'node:assert/strict';import {normalize,dateKey,ranges} from '../src/adapters.js';import worker,{verifyAccess} from '../src/worker.js';
const date='2026-12-20';
test('YK joins verified headers and preserves independently recorded totals',()=>{
 const rows=normalize('yk',{
 daily:[['Date','Total calories (kcal)','Active calories (kcal)','Resting calories (kcal)','Steps'],[date,2200,450,1750,8000]],
 nutrition:[['Date','Food kcal','Expenditure kcal','Deficit kcal (+) / surplus (-)','Notes'],[date,2050,2300,250,'Закрыт']],
 foods:[['Date','Food / drink','Calories (kcal)','Protein (g)','Fat (g)','Carbs (g)'],[date,'test',2050,100,60,220]],
 weight:[['Date','Weight (kg)'],[date,80]],
 sleep:[['Date (wake day)','Sleep (hours)','Sleep score'],[date,7.5,84]],
 hrv:[['Date','Last night HRV (ms)'],[date,40]]
 },{today:'2026-12-21'});
 assert.equal(rows.length,1); const r=rows[0];assert.equal(r.burn,2300);assert.equal(r.balance,250);assert.equal(r.status,'closed');assert.equal(r.sleepMinutes,450);assert.equal(r.protein,100);assert.equal(r.hrv,40);
});
test('Missing and partial values are not zeroes or treated as confirmed',()=>{
 const rows=normalize('yk',{appleDaily:[['Date','BasalEnergyBurned sum (Cal)','ActiveEnergyBurned sum (Cal)'],[date,400,55]],nutrition:[['Date','Food kcal','Expenditure kcal','Deficit kcal (+) / surplus (-)'],['2026-12-21',2000,2400,400]]},{today:'2026-12-21'});
 assert.equal(rows[0].partialBurn,455);assert.equal(rows[0].burn,null);assert.equal(rows[0].balance,null);assert.equal(rows[1].status,'open');
});
test('historical balance may reconstruct expenditure, flagged as estimate',()=>{
 const rows=normalize('yk',{nutrition:[['Date','Food kcal','Expenditure kcal','Deficit kcal (+) / surplus (-)'],[date,2000,null,100]]},{today:'2026-12-21'});
 assert.equal(rows[0].burn,2100);assert.equal(rows[0].status,'estimate');assert.ok(rows[0].estimated.includes('burn'));
});
test('VK has separately mapped headers; sleep night shifts to wake date',()=>{
 const rows=normalize('vk',{daily:[['Date','Steps','Active energy (kcal)','Total energy (kcal)'],[date,5000,400,2200]],renpho:[['Date','Weight (kg)'],[date,78]],weight:[['Date','Weight (kg)'],[date,80]],sleep:[['Date (night of)','Asleep (min)'],['2026-12-19',430]]},{today:'2026-12-21'});
 assert.equal(rows[0].weight,78);assert.equal(rows[0].sleepMinutes,430);assert.equal(rows[0].food,null);assert.equal(rows[0].balance,null);
});
test('robust calendar dates including Sheets numeric dates',()=>{assert.equal(dateKey(46376),'2026-12-20');assert.equal(dateKey('2026-02-30'),null);assert.equal(dateKey('20.12.2026'),date)});
test('API fails closed when configuration is absent; never calls Sheets',async()=>{
 const req=new Request('https://health.example/api/v1/yk/report');
 const response=await worker.fetch(req,{});
 assert.equal(response.status,503);assert.equal((await response.json()).error,'not_configured');assert.equal(response.headers.get('Cache-Control'),'private, no-store, max-age=0');
});
test('API denies unverified request with all bindings populated',async()=>{
 const req=new Request('https://health.example/api/v1/vk/report');
 const response=await worker.fetch(req,{ACCESS_TEAM_DOMAIN:'https://example.cloudflareaccess.com',ACCESS_AUD:'aud',ACCESS_ALLOWED_DOMAIN:'example.com',VK_SHEET_ID:'example',GOOGLE_SERVICE_ACCOUNT:'{}'});
 assert.equal(response.status,403);assert.equal(await verifyAccess(req,{}),null);
});
test('Access verifies signature, issuer, expiration and audience; other domains are forbidden',async t=>{
 const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk=await crypto.subtle.exportKey('jwk',key.publicKey);jwk.kid='unit-test';let fetches=0;
 t.mock.method(globalThis,'fetch',async url=>{fetches++;assert.match(String(url),/\/cdn-cgi\/access\/certs$/);return Response.json({keys:[jwk]})});
 const env={ACCESS_TEAM_DOMAIN:'https://test.cloudflareaccess.com',ACCESS_AUD:'aud',ACCESS_ALLOWED_DOMAIN:'example.com',YK_SHEET_ID:'test',VK_SHEET_ID:'test',GOOGLE_SERVICE_ACCOUNT:'{}'};
 const enc=v=>Buffer.from(JSON.stringify(v)).toString('base64url'),header=enc({alg:'RS256',kid:'unit-test'}),data={iss:env.ACCESS_TEAM_DOMAIN,aud:['aud'],email:'yk@example.com',exp:Date.now()/1000+60};
 const token=async (payload)=>{const base=header+'.'+enc(payload),signature=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,new TextEncoder().encode(base));return base+'.'+Buffer.from(signature).toString('base64url')};
 const req=(JWT,p='yk')=>new Request('https://health.example/api/v1/'+p+'/report',{headers:{'cf-access-jwt-assertion':JWT}});
 const good=await token(data);assert.equal(await verifyAccess(req(good),env),'yk@example.com');assert.equal(await verifyAccess(req(await token({...data,aud:['other']})),env),null);
 assert.equal(await verifyAccess(req(await token({...data,exp:Date.now()/1000-5})),env),null);
 assert.equal(await verifyAccess(req(good.split('.')[0]+'.'+enc({...data,email:'vk@example.com'})+'.'+good.split('.')[2]),env),null);
 for(const email of ['outsider@elsewhere.com','out@badexample.com','out@example.com.evil.test','out@sub.example.com','fake@example.com@example.com']){for(const profile of ['yk','vk']){const blocked=await worker.fetch(req(await token({...data,email}),profile),env);assert.equal(blocked.status,403);}}
 const missing=await worker.fetch(req(good),{...env,ACCESS_ALLOWED_DOMAIN:undefined});assert.equal(missing.status,503);
 const wildcard=await worker.fetch(req(good),{...env,ACCESS_ALLOWED_DOMAIN:'*'});assert.equal(wildcard.status,503);assert.equal(fetches,1);
});

test('A shared read-only credential serves both workbooks for a verified Workspace domain identity',async t=>{
 const accessKey=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const jwk=await crypto.subtle.exportKey('jwk',accessKey.publicKey);jwk.kid='shared-test';
 const googleKey=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
 const pem='-----BEGIN PRIVATE KEY-----\n'+Buffer.from(await crypto.subtle.exportKey('pkcs8',googleKey.privateKey)).toString('base64')+'\n-----END PRIVATE KEY-----';
 const env={ACCESS_TEAM_DOMAIN:'https://shared.cloudflareaccess.com',ACCESS_AUD:'shared-aud',ACCESS_ALLOWED_DOMAIN:'example.com',YK_SHEET_ID:'yk-test-sheet',VK_SHEET_ID:'vk-test-sheet',GOOGLE_SERVICE_ACCOUNT:JSON.stringify({client_email:'health-reader@example.com',private_key:pem,private_key_id:'unit-test'})};
 let tokenCalls=0;const workbookCalls=[];
 const entries=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
 const base=entries({alg:'RS256',kid:'shared-test'})+'.'+entries({iss:env.ACCESS_TEAM_DOMAIN,aud:['shared-aud'],email:'family@example.com',exp:Date.now()/1000+60});
 const token=base+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',accessKey.privateKey,new TextEncoder().encode(base))).toString('base64url');
 t.mock.method(globalThis,'fetch',async (url,options)=>{
  const u=new URL(url);
  if(u.pathname.endsWith('/cdn-cgi/access/certs'))return Response.json({keys:[jwk]});
  if(u.hostname==='oauth2.googleapis.com'){
   tokenCalls++;const parts=options.body.get('assertion').split('.');const claim=JSON.parse(Buffer.from(parts[1],'base64url'));
   assert.equal(claim.iss,'health-reader@example.com');assert.equal(claim.scope,'https://www.googleapis.com/auth/spreadsheets.readonly');
   assert.ok(await crypto.subtle.verify('RSASSA-PKCS1-v1_5',googleKey.publicKey,Buffer.from(parts[2],'base64url'),new TextEncoder().encode(parts[0]+'.'+parts[1])));
   return Response.json({access_token:'mock-token',expires_in:3600});
  }
  assert.equal(u.hostname,'sheets.googleapis.com');assert.equal(options.headers.Authorization,'Bearer mock-token');
  const profile=u.pathname.includes('yk-test-sheet')?'yk':'vk';
  assert.equal(u.pathname,'/v4/spreadsheets/'+env[profile.toUpperCase()+'_SHEET_ID']+'/values:batchGet');
  assert.deepEqual(u.searchParams.getAll('ranges'),Object.values(ranges[profile]));
  workbookCalls.push(profile);return Response.json({valueRanges:Object.values(ranges[profile]).map(()=>({values:[]}))});
 });
 for(const profile of ['yk','vk']){
  const req=new Request('https://health.example/api/v1/'+profile+'/report',{headers:{'cf-access-jwt-assertion':token}});
  const res=await worker.fetch(req,env);assert.equal(res.status,200);assert.equal((await res.json()).profile,profile);
 }
 assert.equal(tokenCalls,1);assert.deepEqual(workbookCalls,['yk','vk']);
 const res=await worker.fetch(new Request('https://health.example/api/v1/yk/report'),{...env,GOOGLE_SERVICE_ACCOUNT:undefined});
 assert.equal(res.status,503);assert.equal(tokenCalls,1);
});
