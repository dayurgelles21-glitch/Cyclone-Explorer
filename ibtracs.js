/* Consulta de IBTrACS. Solo se solicitan variables USA para posiciones e intensidad. */
const IBTRACS_ENDPOINT="https://erddap.aoml.noaa.gov/hdb/erddap/tabledap/IBTrACS_since1980_1.csv";
const USA_COLUMNS=["sid","season","name","basin","time","usa_agency","usa_lat","usa_lon","usa_wind","usa_pres","usa_status"];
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
  const constraints=[];
  if(term)constraints.push(`name=~.*${term.toUpperCase().replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}.*`);
  if(year)constraints.push(`season=${year}`);
  if(basin)constraints.push(`basin=${basin}`);
  const query=USA_COLUMNS.join(",")+(constraints.length?"&"+constraints.join("&"):"");
  const url=IBTRACS_ENDPOINT+"?"+query.split("&").map((part,i)=>i===0?encodeURIComponent(part):part.split("=").map(encodeURIComponent).join("=")).join("&");
  const response=await fetch(url);
  if(!response.ok)throw new Error(`NOAA respondió HTTP ${response.status}`);
  const rows=parseCSV(await response.text());
  if(rows.length<3) return [];
  const headers=rows[0].map(x=>x.trim().toLowerCase());
  const data=rows.slice(2).filter(r=>r.length>=headers.length);
  const at=k=>headers.indexOf(k);
  const storms=new Map();
  for(const r of data){
    const sid=r[at("sid")];if(!sid)continue;
    if(!storms.has(sid))storms.set(sid,{sid,season:r[at("season")],name:r[at("name")],basin:r[at("basin")],points:[]});
    const s=storms.get(sid),lat=cleanNumber(r[at("usa_lat")]),lon=cleanNumber(r[at("usa_lon")]);
    if(lat!==null&&lon!==null)s.points.push({time:r[at("time")],lat,lon,wind:cleanNumber(r[at("usa_wind")]),pres:cleanNumber(r[at("usa_pres")]),status:r[at("usa_status")]||"Sin datos",agency:r[at("usa_agency")]||"Sin datos"});
  }
  return [...storms.values()].map(s=>({...s,points:s.points.sort((a,b)=>a.time.localeCompare(b.time))}));
}
