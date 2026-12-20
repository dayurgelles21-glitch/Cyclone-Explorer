/* Consulta optimizada de IBTrACS. Posiciones e intensidad: solo variables USA. */
const IBTRACS_ENDPOINT="https://erddap.aoml.noaa.gov/hdb/erddap/tabledap/IBTrACS_since1980_1.csv";
const USA_COLUMNS=["sid","season","name","basin","time","usa_agency","usa_lat","usa_lon","usa_wind","usa_pres","usa_status"];
const SEARCH_CACHE_PREFIX="ce_ibtracs_search_v21_";
function parseCSV(text){
  const rows=[];let row=[],field="",quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++}else if(c==='"')quoted=false;else field+=c}
    else if(c==='"')quoted=true;else if(c===","){row.push(field);field=""}
    else if(c==="\n"){row.push(field);rows.push(row);row=[];field=""}
    else if(c!=="\r")field+=c;
  }
  if(field.length||row.length){row.push(field);rows.push(row)}
  return rows;
}
function cleanNumber(v){if(!v||v===" "||v==="NaN"||v==="null")return null;const n=Number(v);return Number.isFinite(n)?n:null}
async function searchIBTrACS({term,year,basin}){
  const name=(term||"").trim().toUpperCase();
  const constraints=[];
  // La igualdad evita el escaneo costoso que provocaba la expresión regular anterior.
  if(name)constraints.push(`name=${name}`);
  if(year)constraints.push(`season=${year}`);
  if(basin)constraints.push(`basin=${basin}`);
  const query=USA_COLUMNS.join(",")+(constraints.length?"&"+constraints.join("&"):"");
  const url=IBTRACS_ENDPOINT+"?"+query.split("&").map((part,i)=>i===0?encodeURIComponent(part):part.split("=").map(encodeURIComponent).join("=")).join("&");
  const cacheKey=SEARCH_CACHE_PREFIX+query;
  try{const cached=sessionStorage.getItem(cacheKey);if(cached){const parsed=JSON.parse(cached);if(Date.now()-parsed.savedAt<86400000)return parsed.storms}}catch(_){}
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),25000);let response;
  try{response=await fetch(url,{signal:controller.signal,cache:"default"})}
  catch(e){if(e.name==="AbortError")throw new Error("La consulta tardó más de 25 segundos. Prueba indicando el nombre completo y el año.");throw e}
  finally{clearTimeout(timeout)}
  if(!response.ok)throw new Error(`NOAA respondió HTTP ${response.status}`);
  const rows=parseCSV(await response.text());if(rows.length<3)return [];
  const headers=rows[0].map(x=>x.trim().toLowerCase());const data=rows.slice(2).filter(r=>r.length>=headers.length);const at=k=>headers.indexOf(k);const storms=new Map();
  for(const r of data){const sid=r[at("sid")];if(!sid)continue;
    if(!storms.has(sid))storms.set(sid,{sid,season:r[at("season")],name:r[at("name")],basin:r[at("basin")],points:[]});
    const s=storms.get(sid),lat=cleanNumber(r[at("usa_lat")]),lon=cleanNumber(r[at("usa_lon")]);
    if(lat!==null&&lon!==null)s.points.push({time:r[at("time")],lat,lon,wind:cleanNumber(r[at("usa_wind")]),pres:cleanNumber(r[at("usa_pres")]),status:r[at("usa_status")]||"Sin datos",agency:r[at("usa_agency")]||"Sin datos"});
  }
  const result=[...storms.values()].map(s=>({...s,points:s.points.sort((a,b)=>a.time.localeCompare(b.time))}));
  try{sessionStorage.setItem(cacheKey,JSON.stringify({savedAt:Date.now(),storms:result}))}catch(_){}
  return result;
}
