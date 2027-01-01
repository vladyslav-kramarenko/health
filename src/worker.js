import {ranges,normalize,dateKey} from './adapters.js';
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=s=>btoa(String.fromCharCode(...new Uint8Array(s))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
const json64=o=>b64(enc.encode(JSON.stringify(o)));
const out=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'}});
const domainValue=value=>{const domain=String(value??'').trim().toLowerCase();return /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(domain)?domain:null};
const allowed=(email,domain)=>{const parts=email.split('@');return parts.length===2&&Boolean(parts[0])&&parts[1]===domain};
let keyCache=new Map(),tokens=new Map();
export async function verifyAccess(request,env){
  if(!env.ACCESS_TEAM_DOMAIN||!env.ACCESS_AUD)return null;
  const issuer=String(env.ACCESS_TEAM_DOMAIN).replace(/\/$/,'');
  if(!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/i.test(issuer))return null;
  const token=request.headers.get('cf-access-jwt-assertion');if(!token||token.length>20000)return null;
  try{
    const parts=token.split('.');if(parts.length!==3||parts.some(p=>!p))return null;
    const header=JSON.parse(dec.decode(un64(parts[0]))),payload=JSON.parse(dec.decode(un64(parts[1]))),now=Date.now()/1000;
    if(header.alg!=='RS256'||typeof header.kid!=='string'||payload.iss!==issuer||!Array.isArray(payload.aud)||!payload.aud.includes(env.ACCESS_AUD)||typeof payload.exp!=='number'||payload.exp<=now||(payload.nbf!==undefined&&(typeof payload.nbf!=='number'||payload.nbf>now))||typeof payload.email!=='string')return null;
    let cached=keyCache.get(issuer);
    if(!cached||cached.expires<Date.now()||!cached.keys.some(k=>k.kid===header.kid)){
      const res=await fetch(issuer+'/cdn-cgi/access/certs',{cf:{cacheTtl:300},signal:AbortSignal.timeout(10000)});if(!res.ok)return null;
      const data=await res.json();if(!Array.isArray(data.keys))return null;
      cached={keys:data.keys,expires:Date.now()+300000};keyCache.set(issuer,cached);
    }
    const jwk=cached.keys.find(k=>k.kid===header.kid&&k.kty==='RSA');if(!jwk)return null;
    const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,un64(parts[2]),enc.encode(parts[0]+'.'+parts[1])))return null;
    return payload.email.trim().toLowerCase();
  }catch{return null}
}
async function googleToken(raw){
  const credentials=JSON.parse(raw),email=credentials.client_email;
  if(typeof email!=='string'||typeof credentials.private_key!=='string')throw Error('Invalid credentials');
  const signatureKey=email+':'+(credentials.private_key_id||'default'),previous=tokens.get(signatureKey);
  if(previous&&previous.until>Date.now())return previous.token;
  const pem=credentials.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'');
  const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const now=Math.floor(Date.now()/1000),assertion=json64({alg:'RS256',typ:'JWT'})+'.'+json64({iss:email,scope:'https://www.googleapis.com/auth/spreadsheets.readonly',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3300});
  const signed=assertion+'.'+b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,enc.encode(assertion)));
  const res=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:signed}),signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error('Google token unavailable');const obj=await res.json();if(typeof obj.access_token!=='string')throw Error('Google token unavailable');
  tokens.set(signatureKey,{token:obj.access_token,until:Date.now()+Math.max(0,Number(obj.expires_in||3600)-60)*1000});return obj.access_token;
}
async function readSheets(profile,env){
  const p=profile.toUpperCase(),id=env[p+'_SHEET_ID'],cred=env.GOOGLE_SERVICE_ACCOUNT;
  if(!id||!cred)throw Error('Missing Google configuration');
  const token=await googleToken(cred),params=new URLSearchParams({valueRenderOption:'UNFORMATTED_VALUE',dateTimeRenderOption:'SERIAL_NUMBER'});
  const sets=Object.entries(ranges[profile]);for(const [,range] of sets)params.append('ranges',range);
  const res=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(id)+'/values:batchGet?'+params,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error('Sheets unavailable');const payload=await res.json();
  if(!Array.isArray(payload.valueRanges)||payload.valueRanges.length!==sets.length)throw Error('Incomplete response');
  const raw=Object.fromEntries(sets.map(([k],i)=>[k,payload.valueRanges[i].values||[]]));return normalize(profile,raw,{start:dateKey(env[p+'_REPORT_START'])});
}
export default {
  async fetch(req,env){
    const url=new URL(req.url),path=url.pathname;
    if(!path.startsWith('/api/'))return env.ASSETS.fetch(req);
    if(req.method!=='GET')return out({error:'method_not_allowed'},405);
    const route=path.match(/^\/api\/v1\/(yk|vk)\/report\/?$/);if(!route)return out({error:'not_found'},404);
    const profile=route[1],p=profile.toUpperCase(),domain=domainValue(env.ACCESS_ALLOWED_DOMAIN);
    // Configuration and authentication are mandatory before any Google credentials are used.
    if(!env.ACCESS_TEAM_DOMAIN||!env.ACCESS_AUD||!domain||!env[p+'_SHEET_ID']||!env.GOOGLE_SERVICE_ACCOUNT)return out({error:'not_configured'},503);
    const email=await verifyAccess(req,env);
    if(!email||!allowed(email,domain))return out({error:'forbidden'},403);
    try{
      const rows=await readSheets(profile,env);
      return out({profile,source:'Google Sheets',timezone:'America/Vancouver',generatedAt:new Date().toISOString(),rows})
    }catch{return out({error:'source_unavailable'},502)}
  }
};
