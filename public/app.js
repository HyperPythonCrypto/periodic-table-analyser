const $=s=>document.querySelector(s);
const state={elements:[],trends:null,selected:null,preview:null,filter:"all",blockFilter:"all",propertyMode:"all",temperature:298.15,temperatureUnit:"K",phaseData:null,ionicDataset:null,covalencyData:null,radiusType:"standard",ionizationStage:1,compare:[],trendFilter:"all",chatHistory:[]};
let searchSuggestionIndex=-1;
let previewTimer=null;
let previewCloseTimer=null;
let covalencyHoverTimer=null;
function scheduleCovalencyDetails(e){clearTimeout(covalencyHoverTimer);if(state.propertyMode!=="covalency"||!e)return;covalencyHoverTimer=setTimeout(()=>{covalencyHoverTimer=null;if(state.propertyMode!=="covalency")return;const record=e.covalency||{};const values=Array.isArray(record.ncert_common_covalencies)?record.ncert_common_covalencies.filter(v=>Number.isFinite(Number(v))).map(Number):[];const maximum=Number(record.ncert_max_covalency);if(Number.isFinite(maximum)&&!values.includes(maximum))values.push(maximum);values.sort((a,b)=>a-b);const row=$("#covalency-hover-values");if(!row)return;row.textContent=values.join(" | ");row.classList.toggle("visible",values.length>0);cancelPreview();if(!state.selected)hidePreview()},500)}
function clearCovalencyDetails(){clearTimeout(covalencyHoverTimer);covalencyHoverTimer=null;const row=$("#covalency-hover-values");if(row){row.textContent="";row.classList.remove("visible")}}
const PREVIEW_DELAY=350;
function schedulePreview(e,tile){clearTimeout(previewTimer);if(!e||state.selected||state.compareMode||$("#covalency-hover-values")?.classList.contains("visible"))return;previewTimer=setTimeout(()=>{previewTimer=null;if(!$("#covalency-hover-values")?.classList.contains("visible"))renderPreview(e,tile)},PREVIEW_DELAY)}
function cancelPreview(){clearTimeout(previewTimer);previewTimer=null}
const CATEGORIES=[
{id:"alkali",name:"Alkali Metals",color:"#FF9100",symbols:["Li","Na","K","Rb","Cs","Fr"]},
{id:"alkaline",name:"Alkaline Earth",color:"#FFD600",symbols:["Be","Mg","Ca","Sr","Ba","Ra"]},
{id:"transition",name:"Transition Metals",color:"#FF9100",symbols:["Sc","Ti","V","Cr","Mn","Fe","Co","Ni","Cu","Zn","Y","Zr","Nb","Mo","Tc","Ru","Rh","Pd","Ag","Cd","Hf","Ta","W","Re","Os","Ir","Pt","Au","Hg","Rf","Db","Sg","Bh","Hs","Mt","Ds","Rg","Cn"]},
{id:"post",name:"Post-Transition",color:"#00E676",symbols:["Al","Ga","In","Sn","Tl","Pb","Bi","Po","Nh","Fl","Mc","Lv"]},
{id:"lanth",name:"Lanthanides",color:"#FF00AA",symbols:["La","Ce","Pr","Nd","Pm","Sm","Eu","Gd","Tb","Dy","Ho","Er","Tm","Yb","Lu"]},
{id:"act",name:"Actinides",color:"#FF00AA",symbols:["Ac","Th","Pa","U","Np","Pu","Am","Cm","Bk","Cf","Es","Fm","Md","No","Lr"]},
{id:"metalloid",name:"Metalloids",color:"#00E676",symbols:["B","Si","Ge","As","Sb","Te"]},
{id:"reactive",name:"Reactive Nonmetals",color:"#00E676",symbols:["H","C","N","O","P","S","Se"]},
{id:"halogen",name:"Halogens",color:"#FFD600",symbols:["F","Cl","Br","I","At","Ts"]},
{id:"noble",name:"Noble Gases",color:"#00A8FF",symbols:["He","Ne","Ar","Kr","Xe","Rn","Og"]}
];
const TREND_MAP={ionization:"ionization-enthalpy",electron:"electron-gain-enthalpy",radius:"atomic-ionic-radius",inert:"inert-pair-effect"};
const esc=s=>String(s??"—").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt=(v,d=2)=>v==null||v===""?"—":Number.isFinite(Number(v))?Number(v).toLocaleString(undefined,{maximumFractionDigits:d}):String(v);
function pos(z){if(z===1)return[1,1];if(z===2)return[1,18];if(z===3)return[2,1];if(z===4)return[2,2];if(z>=5&&z<=10)return[2,z+8];if(z===11)return[3,1];if(z===12)return[3,2];if(z>=13&&z<=18)return[3,z];if(z>=19&&z<=36)return[4,z-18];if(z>=37&&z<=54)return[5,z-36];if(z>=55&&z<=56)return[6,z-54];if(z>=57&&z<=71)return null;if(z>=72&&z<=86)return[6,z-68];if(z>=87&&z<=88)return[7,z-86];if(z>=89&&z<=103)return null;return[7,z-100]}
function category(e){return CATEGORIES.find(c=>categoryMatches(e,c))||{name:e.category||"Unknown",color:"#A1A8B8"}}
const CATEGORY_ALIASES={"alkali metals":["alkali metal"],"alkaline earth":["alkaline earth metal"],"transition metals":["transition metal"],"post-transition":["post-transition metal"],"metalloids":["metalloid"],"reactive nonmetals":["diatomic nonmetal","polyatomic nonmetal","nonmetal"],"halogens":["diatomic nonmetal","polyatomic nonmetal"],"noble gases":["noble gas"]};
function categoryMatches(e,c){
 const z=Number(e.atomic_number),raw=String(e.category||"").trim().toLowerCase(),name=c.name.toLowerCase();
 if(c.id==="lanth")return z>=57&&z<=71;
 if(c.id==="act")return z>=89&&z<=103;
 if(c.id==="halogen")return Number(e.group)===17&&["F","Cl","Br","I","At","Ts"].includes(e.symbol);
 if(c.id==="metalloid")return ["B","Si","Ge","As","Sb","Te"].includes(e.symbol);
 if(c.id==="reactive")return ["H","C","N","O","P","S","Se"].includes(e.symbol);
 if(c.id==="noble")return Number(e.group)===18;
 if(c.symbols.includes(e.symbol))return true;
 const aliases=CATEGORY_ALIASES[name]||[name.replace(/s$/,"")];
 return aliases.includes(raw);
}
function trendSet(id){return new Set((state.trends?.categories.find(c=>c.id===id)?.anomalies||[]).flatMap(a=>a.elements||[]))}
function searchMatches(e){const q=$("#element-search").value.trim().toLowerCase();return !q||[e.name,e.symbol,String(e.atomic_number)].some(x=>String(x).toLowerCase().includes(q))}
function isFiltered(e){if(state.examFilterSymbols?.length&&!state.examFilterSymbols.includes(e.symbol))return false;if(state.blockFilter!=="all"&&e.block!==state.blockFilter)return false;const activeCategory=state.hoverCategory||state.activeCategory;if(activeCategory&&!categoryMatches(e,CATEGORIES.find(c=>c.id===activeCategory)))return false;if(!searchMatches(e))return false;switch(state.filter){case"aufbau":return !!e.has_aufbau_exception;case"ionization":return trendSet(TREND_MAP.ionization).has(e.symbol);case"electron":return trendSet(TREND_MAP.electron).has(e.symbol);case"radius":return trendSet(TREND_MAP.radius).has(e.symbol)||trendSet("contraction").has(e.symbol);case"inert":return trendSet(TREND_MAP.inert).has(e.symbol);default:return true}}
function phase(e){const d=state.phaseData;if(!d)return"unknown";const T=state.temperature,sub=d.sublimation_points_1atm?.[e.symbol],mp=d.melting_points?.[e.symbol],bp=d.boiling_points?.[e.symbol];if(sub!=null)return T<sub?"solid":"gas";if(e.symbol==="He")return T<(bp??4.222)?"liquid":"gas";if(mp==null)return"unknown";if(T<mp)return"solid";if(bp==null)return"unknown";return T<bp?"liquid":"gas"}
function updateTemperatureTiles(){document.querySelectorAll(".element-tile").forEach(tile=>{const e=state.elements[Number(tile.dataset.z)-1];if(!e)return;const p=phase(e);tile.classList.remove("phase-solid","phase-liquid","phase-gas","phase-unknown");tile.classList.add("phase-"+p);const value=tile.querySelector(".metric");if(value)value.textContent=p.toUpperCase();tile.title=e.name+": "+(p==="unknown"?"PHASE UNDETERMINED — required transition data unavailable":p.toUpperCase())+" at "+state.temperature+" K"});if(state.selected||state.preview)restoreElementCard()}
const MODE_CYCLE=[
 {id:"all",title:"All Elements",kind:"filter",filter:"all"},
 {id:"aufbau",title:"Aufbau Exceptions",kind:"filter",filter:"aufbau"},
 {id:"ionization-anomalies",title:"Ionization Anomalies",kind:"filter",filter:"ionization"},
 {id:"inert-pair",title:"Inert Pair Effect",kind:"filter",filter:"inert"},
 {id:"electronegativity",title:"Electronegativity",kind:"metric",field:"electronegativity_pauling",unit:"Pauling",prefix:"χ",digits:2},
 {id:"electron-affinity",title:"Electron Affinity",kind:"metric",field:"electron_affinity_kj_mol",unit:"kJ mol⁻¹",prefix:"EA",digits:1},
 {id:"electron-gain-enthalpy",title:"Electron Gain Enthalpy",kind:"metric",field:"electron_gain_enthalpy_kj_mol",unit:"kJ mol⁻¹",prefix:"ΔegH",digits:1,signed:true},
 {id:"atomic-radius",title:"Atomic Radius",kind:"metric",field:"atomic_radius_pm",unit:"pm",digits:0},
 {id:"temperature",title:"State at Temperature (K)",kind:"temperature"},
 {id:"melting-point",title:"Melting Point",kind:"metric",field:"melting_point_k",unit:"K",digits:1},
 {id:"boiling-point",title:"Boiling Point",kind:"metric",field:"boiling_point_k",unit:"K",digits:1},
 {id:"enthalpy-fusion",title:"Enthalpy of Fusion",kind:"metric",dataField:"enthalpy_fusion_kj_mol",unit:"kJ mol⁻¹",digits:2},
 {id:"enthalpy-vaporization",title:"Enthalpy of Vaporization",kind:"metric",dataField:"enthalpy_vaporization_kj_mol",unit:"kJ mol⁻¹",digits:2},
 {id:"entropy-vaporization",title:"Entropy of Vaporization",kind:"metric",dataField:"entropy_vaporization_j_mol_k",unit:"J mol⁻¹ K⁻¹",digits:2},
 {id:"ionization-enthalpy",title:"Ionization Enthalpy",kind:"metric",unit:"kJ mol⁻¹",digits:0},
 {id:"atomic-mass",title:"Atomic Mass",kind:"metric",field:"standard_atomic_weight",unit:"u",digits:2},
 {id:"covalency",title:"Maximum Covalency (NCERT)",kind:"metric",unit:"covalency",digits:0},
 {id:"aqueous-ionic-mobility",title:"Aqueous Ionic Mobility",kind:"metric",ionicField:"mobility_1e4",unit:"10⁻⁴ cm² V⁻¹ s⁻¹",digits:2},
 {id:"lattice-enthalpy",title:"Lattice Dissociation Enthalpy",kind:"metric",ionicField:"lattice_kJ_mol",unit:"kJ mol⁻¹",digits:0}
];
function activeMode(){const mode=MODE_CYCLE.find(m=>m.id===state.propertyMode)||MODE_CYCLE[0];return mode.id==="ionization-enthalpy"?{...mode,title:"Ionization Enthalpy "+state.ionizationStage}:mode}
const RADIUS_TYPES=[["standard","Standard"],["covalent","Covalent"],["metallic","Metallic"],["van_der_waals","van der Waals"]];
const RADIUS_FIELDS={standard:"atomic_radius_pm",covalent:"covalent_radius_pm",metallic:"metallic_radius_pm",van_der_waals:"van_der_waals_radius_pm"};
const RADIUS_LABELS={standard:"Standard",covalent:"Covalent",metallic:"Metallic",van_der_waals:"van der Waals"};
function radiusNumber(e,mode=state.radiusType){const raw=e?.[RADIUS_FIELDS[mode]||RADIUS_FIELDS.standard];return raw==null||raw===""||!Number.isFinite(Number(raw))?null:Number(raw)}
function radiusTypeLabel(e,mode="standard"){if(mode!=="standard")return radiusNumber(e,mode)==null?"Unmeasured":RADIUS_LABELS[mode];const raw=String(e?.atomic_radius_type||"").trim();if(radiusNumber(e,"standard")==null||!raw||/unmeasured/i.test(raw))return "Unmeasured";const key=raw.toLowerCase();return key.includes("van der waals")?"van der Waals":key.charAt(0).toUpperCase()+key.slice(1)}
function radiusDisplay(e,mode=state.radiusType){const n=radiusNumber(e,mode);return n==null?"N/M":fmt(n,0)+" pm"}
function metric(e){const m=activeMode();if(m.kind!=="metric")return NaN;if(m.id==="covalency"){const value=e.covalency?.ncert_max_covalency;return value==null||!Number.isFinite(Number(value))?NaN:Number(value)}if(m.id==="atomic-radius"){const value=radiusNumber(e);return value==null?NaN:value}const raw=m.id==="ionization-enthalpy"?(e.ionization_energies_kj_mol?.[state.ionizationStage-1]??null):m.ionicField?(e.ionic_properties?.[m.ionicField]):m.dataField?state.phaseData?.[m.dataField]?.[e.symbol]:m.id==="melting-point"?state.phaseData?.melting_points?.[e.symbol]:m.id==="boiling-point"?state.phaseData?.boiling_points?.[e.symbol]:e[m.field];if(raw==null||raw==="")return NaN;const value=Number(raw);return Number.isFinite(value)?value:NaN}
function valid(v){return Number.isFinite(v)}
function convertKelvin(k){switch(state.temperatureUnit){case"°C":return k-273.15;case"°F":return(k-273.15)*9/5+32;case"°R":return k*9/5;default:return k}}function metricDisplay(v,m){if(!valid(v))return"N/A";if(m.id==="melting-point"||m.id==="boiling-point")return fmt(convertKelvin(v),2)+" "+state.temperatureUnit;return fmt(v,m.digits)}
function heatStyle(e){const m=activeMode();if(m.kind!=="metric")return"";const values=state.elements.map(metric).filter(valid),v=metric(e);if(!valid(v)||!values.length)return"";const min=Math.min(...values),max=Math.max(...values),t=max===min?.5:(v-min)/(max-min);const hue=210-210*t;return"--heat-bg:hsla("+hue+",78%,22%,.92);--heat-border:hsla("+hue+",88%,54%,.9)"}
function tile(e){const selected=state.selected?.atomic_number===e.atomic_number,comp=state.compare.some(x=>x.atomic_number===e.atomic_number),searchActive=$("#search-dock")&&$("#search-dock").classList.contains("expanded"),searchQueryActive=searchActive&&$("#element-search").value.trim().length>0,match=searchQueryActive&&searchMatches(e),m=activeMode(),v=metric(e);let value=m.kind==="filter"?(m.id==="all"?fmt(e.atomic_mass,3):m.id==="aufbau"?(e.has_aufbau_exception?"EXC":"—"):m.id==="ionization-anomalies"?(trendSet(TREND_MAP.ionization).has(e.symbol)?"IE":"—"):(trendSet(TREND_MAP.inert).has(e.symbol)?"IP":"—")):m.kind==="temperature"?phase(e).toUpperCase():metricDisplay(v,m);const ph=m.kind==="temperature"?" phase-"+phase(e):"";const heat=m.kind==="metric"?" heatmap":"";const missing=m.kind==="metric"&&!valid(v);const sub=state.phaseData?.sublimation_points_1atm?.[e.symbol];const subliming=missing&&sub!=null;if(missing)value="N/M";const outlier=m.id==="entropy-vaporization"&&valid(v)&&(v<85||v>88);const tip=m.id==="covalency"?"":m.kind==="metric"?(missing?(subliming?"Sublimes at 1 atm · "+fmt(sub,2)+" K":"Unmeasured"):(m.title+": "+fmt(v,m.digits)+" "+m.unit+(outlier?" · Deviates from Trouton’s Rule (~85–88 J mol⁻¹ K⁻¹)":""))):m.kind==="temperature"?(e.name+": "+(phase(e)==="unknown"?"PHASE UNDETERMINED — required transition data unavailable":phase(e).toUpperCase())+" at "+state.temperature+" K"):(e.name+" · "+e.symbol);return '<button class="element-tile '+e.block+(isFiltered(e)?"":" dim")+(selected?" selected":"")+(comp?" compare-selected":"")+(searchQueryActive?(match?" search-match":" search-dim"):"")+heat+ph+(missing?" heatmap-unmeasured":"")+(outlier?" trouton-deviation":"")+'" style="'+heatStyle(e)+'" data-z="'+e.atomic_number+'" title="'+esc(tip)+'" aria-label="'+esc(e.name)+" ("+e.symbol+"), atomic number "+e.atomic_number+'"><span class="number">'+e.atomic_number+'</span>'+(e.has_aufbau_exception?'<i class="exception-dot" title="Aufbau configuration exception"></i>':"")+(subliming?'<span class="sublimation-badge">Sublimes</span>':"")+(outlier?'<span class="trouton-badge">Δ</span>':"")+'<span class="symbol">'+e.symbol+'</span><span class="metric">'+esc(value)+'</span></button>'}
function shellDistribution(z){const order=[[1,2],[2,8],[3,18],[4,32],[5,18],[6,8],[7,2]];let left=z;return order.map(x=>{const n=Math.min(left,x[1]);left-=n;return n}).filter((x,i)=>x||i<3).join(", ")}
function configPretty(s){return esc(String(s||"—"))}
const NOBLE_GAS_CORES={
 He:"1s2",
 Ne:"1s2 2s2 2p6",
 Ar:"1s2 2s2 2p6 3s2 3p6",
 Kr:"1s2 2s2 2p6 3s2 3p6 4s2 3d10 4p6",
 Xe:"1s2 2s2 2p6 3s2 3p6 4s2 3d10 4p6 5s2 4d10 5p6",
 Rn:"1s2 2s2 2p6 3s2 3p6 4s2 3d10 4p6 5s2 4d10 5p6 6s2 4f14 5d10 6p6"
};
const ORBITAL_ORDER={s:0,p:1,d:2,f:3};
function expandConfiguration(config){
 const cores={He:"1s2",Ne:"1s2 2s2 2p6",Ar:"1s2 2s2 2p6 3s2 3p6",Kr:"1s2 2s2 2p6 3s2 3p6 4s2 3d10 4p6",Xe:"1s2 2s2 2p6 3s2 3p6 4s2 3d10 4p6 5s2 4d10 5p6",Rn:"1s2 2s2 2p6 3s2 3p6 4s2 3d10 4p6 5s2 4d10 5p6 6s2 4f14 5d10 6p6"};
 return String(config||"").replace(/\[(He|Ne|Ar|Kr|Xe|Rn)\]/g,(_,core)=>cores[core]||"");
}
function electronConfigurationData(config){
 const orbitals=parseOrbitals(config),shells={},subshells={s:0,p:0,d:0,f:0};let unpaired=0,total=0,validConfig=true;
 for(const o of orbitals){const capacity=2*(2*ORBITAL_ORDER[o.l]+1),deg=capacity/2;if(o.count<0||o.count>capacity)validConfig=false;shells[o.n]=(shells[o.n]||0)+o.count;subshells[o.l]+=o.count;total+=o.count;unpaired+=o.count<=deg?o.count:Math.max(0,capacity-o.count)}
 return {orbitals,shells,subshells,unpaired,total,valid:validConfig&&orbitals.length>0};
}
function electronShellDistribution(config){const d=electronConfigurationData(config);return Object.keys(d.shells).sort((a,b)=>+a-+b).map(n=>d.shells[n]).join(", ")||"—"}
function valenceElectronCount(e,d){
 const n=Math.max(...Object.keys(d.shells).map(Number));
 const count=(shell,subshell)=>d.orbitals.find(o=>o.n===shell&&o.l===subshell)?.count||0;
 if(e.block==="d")return count(n,"s")+count(n-1,"d");
 if(e.block==="f")return count(n,"s")+count(n-1,"d")+count(n-2,"f");
 return d.shells[n]||0;
}
function fullConfigurationMarkup(config){
 const expanded=expandConfiguration(config);
 const parts=[...expanded.matchAll(/(\d+)([spdf])(\d+)/g)].map(m=>m[1]+m[2]+"<sup>"+m[3]+"</sup>");
 if(!parts.length)return "";
 return '<div class="full-config-expanded"><span>Full configuration</span><code>'+parts.join(" ")+'</code></div>';
}
function positionInspector(e,tile){const card=$("#inspector"),r=tile?.getBoundingClientRect();if(!card||!r)return;const rightSide=r.left+r.width/2>window.innerWidth/2;const width=Math.min(370,window.innerWidth-28);const height=Math.min(card.scrollHeight||520,window.innerHeight-28);const top=Math.max(14,Math.min(window.innerHeight-height-14,r.top+r.height/2-height/2));card.style.setProperty("top",top+"px","important");card.style.setProperty("left",rightSide?"14px":"auto","important");card.style.setProperty("right",rightSide?"auto":"14px","important");card.style.setProperty("width",width+"px","important");card.dataset.side=rightSide?"left":"right"}
function renderPreview(e,tile){if(!e||state.selected||state.compareMode)return;state.preview=e;renderInspector(e,tile)}
function hidePreview(){if(state.selected)return;const card=$("#inspector");if(!card||!card.classList.contains("open")){state.preview=null;return}clearTimeout(previewCloseTimer);card.classList.add("closing");previewCloseTimer=setTimeout(()=>{if(!state.selected){card.classList.remove("open","closing");state.preview=null}previewCloseTimer=null},430)}
function renderMatrix(){const matrix=$("#series-matrix");if(!matrix)return;const current=state.activeCategory;matrix.innerHTML=CATEGORIES.map(c=>'<button class="series-pill '+(current===c.id?"active":"")+'" data-category="'+c.id+'" style="--cat:'+c.color+'" title="'+esc(c.name)+'">'+esc(c.name)+'</button>').join("");matrix.querySelectorAll("button").forEach(b=>{b.onmouseenter=()=>{if(state.compareMode)return;state.hoverCategory=b.dataset.category;renderTiles()};b.onmouseleave=()=>{if(state.compareMode)return;state.hoverCategory=null;renderTiles()};b.onclick=()=>{if(state.compareMode)return;state.activeCategory=state.activeCategory===b.dataset.category?null:b.dataset.category;renderMatrix();renderTiles()}})}
function renderTiles(){cancelPreview();const main=state.elements.filter(e=>e.block!=="f");$("#elements").innerHTML=main.map(e=>{const p=pos(e.atomic_number);return p?'<div class="element-slot" style="grid-column:'+p[1]+';grid-row:'+p[0]+'">'+tile(e)+'</div>':""}).join("")+'<div class="f-placeholder" style="grid-column:3;grid-row:6">57–71<br>Lanthanides</div><div class="f-placeholder" style="grid-column:3;grid-row:7">89–103<br>Actinides</div>';$("#lanthanides").innerHTML=state.elements.slice(56,71).map(tile).join("");$("#actinides").innerHTML=state.elements.slice(88,103).map(tile).join("");document.querySelectorAll(".element-tile").forEach(b=>{const e=state.elements[+b.dataset.z-1];b.addEventListener("mouseenter",()=>{if(state.propertyMode!=="covalency")schedulePreview(e,b);scheduleCovalencyDetails(e)});b.addEventListener("mouseleave",event=>{clearCovalencyDetails();cancelPreview();if(!state.selected&&event.relatedTarget?.closest?.("#inspector")!==$("#inspector"))hidePreview()});b.addEventListener("focus",()=>{if(state.propertyMode!=="covalency")schedulePreview(e,b)});b.addEventListener("blur",()=>{cancelPreview();if(!state.selected)hidePreview()});b.onclick=()=>{if($("#search-dock").classList.contains("expanded")&&searchMatches(e))closeSearch();state.compareMode?pickCompare(e):selectElement(e,b)}});document.querySelectorAll(".series-pill").forEach(b=>b.classList.toggle("active",b.dataset.category===state.activeCategory));const blockLegend=$("#block-legend");if(blockLegend)blockLegend.style.opacity=state.propertyMode==="exceptions"?".85":".3";renderHeatmapLegend()}
function selectElement(e,tile){state.selected=e;state.preview=e;renderTiles();const activeTile=document.querySelector('.element-tile[data-z="'+e.atomic_number+'"]')||tile;renderInspector(e,activeTile)}
function parseOrbitals(config){
 const found=[...expandConfiguration(config).matchAll(/(\d+)([spdf])(\d+)/g)].map(m=>({n:Number(m[1]),l:m[2],count:Number(m[3])}));
 const seen=new Set();return found.filter(o=>{const k=o.n+o.l;if(seen.has(k))return false;seen.add(k);return true}).sort((a,b)=>(a.n+ORBITAL_ORDER[a.l])-(b.n+ORBITAL_ORDER[b.l])||a.n-b.n);
}
function orbitalDiagram(e){
 const d=electronConfigurationData(e.actual_electronic_configuration);
 if(!d.valid)return '<section class="orbital-card"><h3>ORBITAL BOX DIAGRAM</h3><p class="orbital-note">A reliable orbital diagram cannot be generated because the ground-state configuration is unavailable or incomplete.</p></section>';
 const boxes=d.orbitals.map(o=>{
  const capacity=2*(2*ORBITAL_ORDER[o.l]+1),deg=capacity/2;
  const arrows=Array.from({length:deg},(_,i)=>(i<o.count?"↑":"")+(i+deg<o.count?"↓":""));
  return '<span class="orbital-sub"><small>'+o.n+o.l+'</small>'+arrows.map(v=>'<i class="orbital-box">'+v+'</i>').join("")+'</span>';
 }).join("");
 return '<section class="orbital-card"><h3>ORBITAL BOX DIAGRAM</h3><div class="orbital-row">'+boxes+'</div><p class="orbital-note">Each box represents one orbital. ↑ and ↓ denote opposite electron spins. Degenerate orbitals are singly occupied with parallel spins before pairing (Hund’s rule).</p></section>';
}
function electronIntelligenceMarkup(e){
 const d=electronConfigurationData(e.actual_electronic_configuration);
 if(!d.valid)return orbitalDiagram(e);
 const magnetic=d.unpaired?"Paramagnetic":"Diamagnetic";
 const sub=Object.entries(d.subshells).filter(([,v])=>v>0).map(([k,v])=>k+" = "+v).join(" · ");
 const highest=Math.max(...Object.keys(d.shells).map(Number));
 const valence=valenceElectronCount(e,d);
 const exception=e.has_aufbau_exception?'<p class="electron-config-warning"><b>Configuration exception.</b> The accepted ground-state assignment differs from the simple Aufbau prediction. The expected and actual configurations are shown above.</p>':"";
 return orbitalDiagram(e)+'<section class="data-card electron-summary"><h3>ELECTRONIC STRUCTURE SUMMARY</h3><div class="property-grid">'+property("Total electrons",d.total)+property("Shell distribution",electronShellDistribution(e.actual_electronic_configuration))+property("Subshell distribution",sub)+property("Outer-shell electrons",d.shells[highest]||0)+property("Valence-electron count*",valence)+property("Unpaired electrons",d.unpaired)+property("Magnetic character",magnetic)+'</div><p class="electron-config-footnote">*For d-block elements, this working count includes ns and (n−1)d electrons; for f-block elements it also includes the differentiating f subshell. Chemical valence depends on bonding and oxidation state. Magnetic character refers to the isolated neutral ground-state atom.</p></section><section class="analysis-card electron-principles"><h3>HOW TO READ THE CONFIGURATION</h3><p><b>Aufbau principle:</b> orbitals are occupied in increasing-energy order as a useful ground-state filling guide. <b>Pauli exclusion principle:</b> an orbital holds at most two electrons with opposite spins. <b>Hund’s rule:</b> degenerate orbitals are singly occupied with parallel spins before pairing.</p>'+exception+'<p class="electron-config-footnote">The displayed configuration is for the neutral atom in its ground state. Excited-state configurations are not listed unless a specific excited state is identified.</p></section>';
}
function property(label,value){return '<div class="property"><span>'+esc(label)+'</span><b>'+esc(value)+'</b></div>'}
function radiusValue(e,type){const fields={covalent:"covalent_radius_pm",metallic:"metallic_radius_pm",van_der_waals:"van_der_waals_radius_pm"};const n=e?.[fields[type]];return n==null||n===""||!Number.isFinite(Number(n))?"N/M":fmt(Number(n),0)+" pm"}
function radiusStatus(e,type){const fields={standard:"atomic_radius_status",covalent:"covalent_radius_status",metallic:"metallic_radius_status",van_der_waals:"van_der_waals_radius_status"};return String(e?.[fields[type]||""]||"").trim().toLowerCase()}
function radiusStatusBadge(e,type){return radiusStatus(e,type)==="predicted"?' <small class="radius-predicted-badge" title="The radius is theoretically predicted or estimated, not experimentally established.">PREDICTED</small>':""}
function trendDeviationMarkup(e){
 const specs=[
  {key:"first_ionization_energy_kj_mol",label:"First ionization enthalpy",unit:"kJ mol⁻¹",cause:"Across a period, increasing effective nuclear charge usually raises IE₁. Subshell energy and paired-electron repulsion can create local dips."},
  {key:"electronegativity_pauling",label:"Electronegativity (Pauling)",unit:"Pauling",cause:"Electronegativity generally rises across a period as effective nuclear charge increases and atomic size contracts. Values depend on the scale and bonding environment."},
  {key:"atomic_radius_pm",label:"Standard atomic radius",unit:"pm",cause:"Atomic radius generally contracts across a period as effective nuclear charge increases. Radius is convention-dependent, so this comparison uses only the dataset's curated standard-radius field."}
 ];
 const peers=state.elements.filter(x=>x.period===e.period);
 const rows=specs.map(s=>{
  const actual=Number(e[s.key]);if(e[s.key]==null||!Number.isFinite(actual))return null;
  const lower=peers.filter(x=>x.atomic_number<e.atomic_number&&x[s.key]!=null&&Number.isFinite(Number(x[s.key]))).sort((a,b)=>b.atomic_number-a.atomic_number)[0];
  const upper=peers.filter(x=>x.atomic_number>e.atomic_number&&x[s.key]!=null&&Number.isFinite(Number(x[s.key]))).sort((a,b)=>a.atomic_number-b.atomic_number)[0];
  if(!lower||!upper)return {label:s.label,actual,unit:s.unit,baseline:null,cause:s.cause};
  const fraction=(e.atomic_number-lower.atomic_number)/(upper.atomic_number-lower.atomic_number);
  const baseline=Number(lower[s.key])+(Number(upper[s.key])-Number(lower[s.key]))*fraction;
  const delta=actual-baseline,pct=baseline!==0?delta/Math.abs(baseline)*100:null;
  return {label:s.label,actual,unit:s.unit,baseline,delta,pct,cause:s.cause,lower,upper};
 }).filter(Boolean);
 const related=[];
 for(const cat of state.trends?.categories||[])for(const anomaly of cat.anomalies||[])if((anomaly.elements||[]).includes(e.symbol))related.push({topic:cat.title,title:anomaly.title,explanation:anomaly.explanation,order:anomaly.order,trap:anomaly.exam_trap});
 const rowHtml=rows.map(r=>'<article class="deviation-row"><div class="deviation-title">'+esc(r.label)+'</div><div class="deviation-values"><span>Observed <b>'+fmt(r.actual,2)+' '+esc(r.unit)+'</b></span>'+(r.baseline==null?'<span class="deviation-muted">Local baseline unavailable (period edge or missing neighbour data).</span>':'<span>Interpolated baseline <b>'+fmt(r.baseline,2)+' '+esc(r.unit)+'</b></span><span class="deviation-delta '+(r.delta>=0?'positive':'negative')+'">Δ '+(r.delta>=0?'+':'')+fmt(r.delta,2)+' '+esc(r.unit)+(r.pct==null?'':' ('+(r.pct>=0?'+':'')+fmt(r.pct,1)+'%)')+'</span><small>Between '+esc(r.lower.symbol)+' and '+esc(r.upper.symbol)+' in Period '+e.period+'</small>')+'</div><p>'+esc(r.cause)+'</p></article>').join('');
 const insightHtml=related.length?'<div class="deviation-insights"><h4>CURATED CHEMICAL EXPLANATIONS</h4>'+related.slice(0,4).map(x=>'<article><small>'+esc(x.topic)+'</small><b>'+esc(x.title)+'</b>'+(x.order?'<span>'+esc(x.order)+'</span>':'')+'<p>'+esc(x.explanation)+'</p>'+(x.trap?'<p class="deviation-trap"><b>Exam trap:</b> '+esc(x.trap)+'</p>':'')+'</article>').join('')+'</div>':'<p class="deviation-muted">No curated anomaly note currently names this element. The numerical comparison above is still available where data permits.</p>';
 return '<section class="data-card trend-deviation-card"><h3>PERIODIC TREND DEVIATION ANALYSIS</h3><p class="deviation-intro">Observed values are compared with a straight-line interpolation between the nearest available elements on either side in the same period. Δ = observed − interpolated baseline. This is a local diagnostic, not a universal theoretical prediction.</p>'+rowHtml+insightHtml+'</section>';
}
function thermodynamicExamHighlights(e){
 const g=state.phaseData?.exam_high_yield_groups||{},sym=e.symbol,items=[];
 const has=key=>Array.isArray(g[key])&&g[key].includes(sym);
 if(has("liquid_at_room_temperature")||has("liquids_at_298_15_K_25C"))items.push("Liquid at room temperature");
 if(has("melts_near_room_temperature")||has("metals_melting_below_373_15_K_100C"))items.push("Melts near room temperature");
 if(has("gases_at_room_temperature"))items.push("Gas at room temperature");
 if(has("no_solid_phase_at_1atm"))items.push("No solid phase at 1 atm");
 if(has("unusual_liquid_behaviour"))items.push("Unusual liquid-phase behaviour");
 if(has("uncertain_bulk_phase"))items.push("Bulk phase is uncertain or not experimentally established");
 if(has("liquids_at_303_15_K_30C"))items.push("Liquid at 30 °C");
 if(has("sublimes_at_1atm")||has("sublimes_at_1_atm_no_normal_liquid"))items.push("Sublimes at 1 atm; no normal liquid phase");
 if(has("common_misconception_has_normal_liquid_phase_at_1_atm"))items.push("Has a normal liquid phase at 1 atm");
 if(has("expands_upon_freezing_negative_dP_dT_fusion_slope"))items.push("Expands on freezing");
 if(has("anomalous_d_block_low_mp_half_or_full_d_subshell"))items.push("d-block melting-point anomaly");
 if(has("anomalous_f_block_low_mp_divalent_metallic_state"))items.push("f-block melting-point anomaly");
 const fixed=g.its90_defining_thermometric_fixed_points||{};
 for(const [key,value] of Object.entries(fixed)){const match=key.match(/^([A-Z][a-z]?)_/);if(match&&match[1]===sym)items.push("ITS-90 "+key.slice(sym.length+1).replace(/_/g," ")+" · "+fmt(value,4)+" K")}
 const trouton=g.troutons_rule_notable_deviations||{};
 if((trouton.low_boiling_quantum_liquids_lower_dSvap||[]).includes(sym))items.push("Low ΔSvap: Trouton’s rule deviation");
 if((trouton.associated_or_polymeric_liquids_higher_dSvap||[]).includes(sym))items.push("High ΔSvap: Trouton’s rule deviation");
 return items;
}
function cardProperty(label,value){if(value==null||value===""||value==="—"||String(value).toLowerCase()==="unknown"||String(value).toLowerCase()==="n/a")return "";return property(label,value)}
function configurationAnomalyMarkup(e){
 const matches=[];
 for(const cat of state.trends?.categories||[])for(const anomaly of cat.anomalies||[])if((anomaly.elements||[]).includes(e.symbol))matches.push(anomaly);
 const notes=[];
 if(e.has_aufbau_exception)notes.push("Aufbau exception: the accepted ground-state configuration differs from the simple Aufbau prediction.");
 for(const anomaly of matches.slice(0,2)){
  const note=String(anomaly.explanation||anomaly.title||"").split(/[.!?]/)[0];
  if(note&&!notes.includes(note))notes.push(note);
 }
 return notes.length?'<p class="electron-config-footnote"><b>Configuration / trend note:</b> '+esc(notes.join(" "))+'</p>':"";
}
function electronStructureSummaryMarkup(e){
 const d=electronConfigurationData(e.actual_electronic_configuration);
 if(!d.valid)return "";
 const valence=valenceElectronCount(e,d);
 const magnetic=d.unpaired?"Paramagnetic":"Diamagnetic";
 const rows=[
  cardProperty("Shell-wise distribution",electronShellDistribution(e.actual_electronic_configuration)),
  cardProperty("Valence-electron count*",String(valence)),
  cardProperty("Unpaired electrons",String(d.unpaired)),
  cardProperty("Magnetic behaviour",magnetic)
 ].filter(Boolean).join("");
 return rows?'<div class="electron-structure-summary"><div class="property-grid">'+rows+'</div><p class="electron-config-footnote">*For d-block elements this working count includes ns and (n−1)d electrons; for f-block elements it also includes the differentiating f subshell. This count is not the same as chemical valency. Magnetic behaviour is for the isolated neutral ground-state atom.</p></div>':"";
}
function renderInspector(e,tile){
 const exception=!!e.has_aufbau_exception;
 const config=exception
  ?'<div class="config-grid"><div class="config-card"><label>EXPECTED AUFBAU</label><code>'+configPretty(e.expected_electronic_configuration)+'</code></div><div class="config-card actual"><label>GROUND-STATE CONFIGURATION</label><code>'+configPretty(e.actual_electronic_configuration)+'</code></div></div>'
  :'<div class="config-grid"><div class="config-card actual"><label>GROUND-STATE CONFIGURATION</label><code>'+configPretty(e.actual_electronic_configuration)+'</code></div></div>';
 const orbital=fullConfigurationMarkup(e.actual_electronic_configuration)+orbitalDiagram(e)+electronStructureSummaryMarkup(e)+configurationAnomalyMarkup(e);
 const oxide=state.oxideNature?.[String(e.atomic_number)];
 const oxideGroups=[['Oxides',oxide?.oxides],['Peroxides',oxide?.peroxides],['Superoxides',oxide?.superoxides],['Oxygen fluorides',oxide?.oxygen_fluorides]];
 const oxideRows=oxideGroups.filter(([,items])=>items?.length).map(([label,items])=>'<div class="oxide-inspector-group"><h4>'+label+'</h4>'+items.map(o=>'<div class="property"><span>'+esc(o.formula+' · OS '+(o.os||'—'))+'</span><b>'+esc(o.nature||'—')+'</b></div>').join('')+'</div>').join('');
 const oxideSection=oxide&&(oxideRows||oxide.note||(oxide.summary&&oxide.summary!=='Unknown'))?'<section class="data-card oxide-inspector"><h3>OXIDE NATURE · '+esc(oxide.summary||'')+'</h3><div class="property-grid">'+(oxideRows||'<p class="oxide-empty">No compounds listed.</p>')+'</div>'+(oxide.note?'<p class="oxide-inspector-note">'+esc(oxide.note)+'</p>':'')+'</section>':'';
  const radiusCards=[["Covalent",radiusValue(e,"covalent"),String(e.atomic_radius_type||"").toLowerCase().startsWith("covalent"),"covalent"],["Metallic",radiusValue(e,"metallic"),String(e.atomic_radius_type||"").toLowerCase().startsWith("metallic"),"metallic"],["van der Waals",radiusValue(e,"van_der_waals"),String(e.atomic_radius_type||"").toLowerCase().startsWith("van der waals"),"van_der_waals"]];
  const radiusSection='<section class="data-card radius-data-card"><h3>ATOMIC RADII <span class="radius-type-badge">ACTIVE: '+esc(radiusTypeLabel(e,state.radiusType))+'</span></h3><div class="radius-property-grid">'+radiusCards.map(([label,value,primary,type])=>'<div class="radius-property'+(primary?' is-standard':'')+'"><span>'+label+(primary?' <small>STANDARD</small>':'')+radiusStatusBadge(e,type)+'</span><b>'+value+'</b></div>').join('')+'</div><p class="electron-config-footnote">Standard value: '+radiusDisplay(e,"standard")+' · '+esc(radiusTypeLabel(e,"standard"))+radiusStatusBadge(e,"standard")+'</p></section>';
  const ionicRadius=e.common_ionic_radius_pm??e.ionic_radius_pm??(e.ionic_radii?.[e.ionic_properties?.ion]??null);
 const ip=e.ionic_properties||{};
 const ionicRows=[cardProperty('Reference ion',ip.ion),cardProperty('Reference compound',ip.lattice_ref),cardProperty('Lattice dissociation enthalpy',ip.lattice_kJ_mol==null?'':fmt(ip.lattice_kJ_mol,0)+' kJ mol⁻¹')].filter(Boolean).join('');
 const secondaryIonRows=(ip.secondary_ions||[]).map(x=>[cardProperty('Ion',x.ion),cardProperty('Mobility',x.mobility_1e4==null?'':fmt(x.mobility_1e4,2)+' × 10⁻⁴ cm² V⁻¹ s⁻¹'),cardProperty('Molar conductivity',x.conductivity_S_cm2_mol==null?'':fmt(x.conductivity_S_cm2_mol,2)+' S cm² mol⁻¹'),cardProperty('Lattice enthalpy',x.lattice_kJ_mol==null?'':fmt(x.lattice_kJ_mol,0)+' kJ mol⁻¹')].filter(Boolean).join('')+(x.note?'<p class="electron-config-footnote">'+esc(x.note)+'</p>':'')).filter(Boolean).join('');
 const electrochemRows=[cardProperty('Limiting ionic mobility',ip.mobility_1e4==null?'':fmt(ip.mobility_1e4,2)+' × 10⁻⁴ cm² V⁻¹ s⁻¹'),cardProperty('Limiting molar ionic conductivity',ip.conductivity_S_cm2_mol==null?'':fmt(ip.conductivity_S_cm2_mol,2)+' S cm² mol⁻¹')].filter(Boolean).join('');
 const electrochemMarkup=electrochemRows?'<details class="additional-radii electrochem-details"><summary>Electrochemistry data</summary><div class="property-grid">'+electrochemRows+'</div></details>':'';
 const poly=state.ionicDataset?.polyatomic_ions||{};
 const polyRows=Object.values(poly).map(x=>'<div class="polyatomic-ion-row"><b>'+esc(x.formula||x.name)+'</b><span>'+esc(x.name||'Polyatomic ion')+(x.charge==null?'':' · charge '+esc(x.charge))+'</span><small>Mobility: '+(x.mobility_1e4==null?'—':fmt(x.mobility_1e4,2)+' × 10⁻⁴ cm² V⁻¹ s⁻¹')+' · Conductivity: '+(x.conductivity_S_cm2_mol==null?'—':fmt(x.conductivity_S_cm2_mol,2)+' S cm² mol⁻¹')+(x.lattice_kJ_mol==null?'':' · Lattice enthalpy: '+fmt(x.lattice_kJ_mol,0)+' kJ mol⁻¹')+'</small>'+(x.lattice_ref?'<small>Reference compound: '+esc(x.lattice_ref)+'</small>':'')+(x.source?'<small>Source: '+esc(x.source)+'</small>':'')+(x.note?'<small>'+esc(x.note)+'</small>':'')+'</div>').join('');
 const polyMarkup=polyRows?'<details class="additional-radii electrochem-details"><summary>Polyatomic ions · limiting data</summary><div class="polyatomic-ion-list">'+polyRows+'</div></details>':'';
 const ionicNotes=[ip.data_confidence?'<p class="electron-config-footnote">Data confidence: '+esc(ip.data_confidence)+'</p>':'',ip.hydrolysis_caveat?'<p class="electron-config-footnote">'+esc(ip.hydrolysis_caveat)+'</p>':''].join('');
 const ionicSection=ionicRows||electrochemMarkup||secondaryIonRows||polyMarkup?'<section class="data-card oxide-inspector"><h3>IONIC PROPERTIES · 25 °C</h3>'+(ionicRows?'<div class="property-grid">'+ionicRows+'</div>':'')+electrochemMarkup+(secondaryIonRows?'<details class="additional-radii electrochem-details"><summary>Additional oxidation-state ions</summary><div class="property-grid">'+secondaryIonRows+'</div></details>':'')+polyMarkup+ionicNotes+'</section>':'';
 const temperature=fmt(state.temperature,2);
 const phaseState=phase(e);
 const phaseEntry=state.phaseData||{};
 const triple=phaseEntry.triple_points?.[e.symbol]||{};
 const phaseValue=(value,unit='',digits=2)=>value==null||value===''?'Not in dataset':fmt(value,digits)+(unit?' '+unit:'');
 const phaseRows=[
  property('Physical state at '+temperature+' K',phaseState&&phaseState!=='unknown'?String(phaseState).toUpperCase():'Not in dataset'),
  property('Melting point (Tₘ)',phaseValue(phaseEntry.melting_points?.[e.symbol],'K')),
  property('Boiling point (Tᵦ)',phaseValue(phaseEntry.boiling_points?.[e.symbol],'K')),
  property('Sublimation temperature at 1 atm',phaseValue(phaseEntry.sublimation_points_1atm?.[e.symbol],'K')),
  property('Triple-point temperature (Tₜ)',phaseValue(triple.T_K,'K',4)),
  property('Triple-point pressure (Pₜ)',phaseValue(triple.P_kPa,'kPa',4)),
  property('Molar enthalpy of fusion (ΔfusH)',phaseValue(phaseEntry.enthalpy_fusion_kj_mol?.[e.symbol],'kJ mol⁻¹')),
  property('Molar enthalpy of vaporization (ΔvapH)',phaseValue(phaseEntry.enthalpy_vaporization_kj_mol?.[e.symbol],'kJ mol⁻¹')),
  property('Molar entropy of fusion (ΔfusS)',phaseValue(phaseEntry.entropy_fusion_j_mol_k?.[e.symbol],'J mol⁻¹ K⁻¹')),
  property('Molar entropy of vaporization (ΔvapS)',phaseValue(phaseEntry.entropy_vaporization_j_mol_k?.[e.symbol],'J mol⁻¹ K⁻¹'))
 ].join('');
 const highlights=thermodynamicExamHighlights(e).map(x=>'<span class="thermo-highlight">'+esc(x)+'</span>').join('');
 const examNote=state.phaseData?.exam_notes?.[e.symbol]||state.phaseData?.elements?.[e.symbol]?.exam_note;
 const covalency=e.covalency||null;
 const covalencyValues=Array.isArray(covalency?.ncert_common_covalencies)?covalency.ncert_common_covalencies:[];
 const covalencyMarkup=covalency?'<section class="data-card covalency-card"><h3>COVALENCY <span class="covalency-status status-'+esc(String(covalency.jee_ncert_status||"").toLowerCase().replace(/[^a-z0-9]+/g,"-"))+'">'+esc(covalency.jee_ncert_status||"Status unavailable") +'</span></h3><div class="covalency-values">'+(covalencyValues.length?covalencyValues.map(value=>'<span class="covalency-chip'+(state.propertyMode==="covalency"?" is-highlighted":"")+'">'+esc(value)+'</span>').join(""):'<span class="covalency-empty">No common NCERT covalency listed</span>')+'</div><div class="property-grid covalency-maxima'+(state.propertyMode==="covalency"?" is-highlighted":"")+'">'+property("NCERT maximum covalency",covalency.ncert_max_covalency==null?"—":String(covalency.ncert_max_covalency))+property("JEE Advanced maximum",covalency.jee_advanced_max_covalency??"—")+'</div>'+(covalency.examples_and_traps?'<p class="covalency-note">'+esc(covalency.examples_and_traps)+'</p>':"")+'</section>':"";
 const atomicRows=[
  cardProperty('Category',category(e).name),
  cardProperty('Atomic weight',e.standard_atomic_weight==null?'':fmt(e.standard_atomic_weight,5)+' u'),
  cardProperty('IE₁',e.ionization_energies_kj_mol?.[0]==null?'':fmt(e.ionization_energies_kj_mol[0],2)+' kJ mol⁻¹'),
  cardProperty('IE₂',e.ionization_energies_kj_mol?.[1]==null?'':fmt(e.ionization_energies_kj_mol[1],2)+' kJ mol⁻¹'),
  cardProperty('IE₃',e.ionization_energies_kj_mol?.[2]==null?'':fmt(e.ionization_energies_kj_mol[2],2)+' kJ mol⁻¹'),
  cardProperty('Electron-gain enthalpy · ΔegH',e.electron_gain_enthalpy_kj_mol==null?'':fmt(e.electron_gain_enthalpy_kj_mol,2)+' kJ mol⁻¹'),
  cardProperty('Electron affinity · energy released',e.electron_affinity_kj_mol==null?'':fmt(e.electron_affinity_kj_mol,2)+' kJ mol⁻¹'),
  cardProperty('Electronegativity (Pauling)',e.electronegativity_pauling==null?'':fmt(e.electronegativity_pauling,2)),
  cardProperty('Oxidation states',(e.oxidation_states||e.common_oxidation_states||[]).join(', '))
 ].filter(Boolean).join('');
 $("#inspector").innerHTML=
  '<header class="inspector-head"><div class="inspector-title">'+esc(e.symbol)+' · '+esc(e.name)+'<small>ATOMIC NUMBER '+e.atomic_number+' · PERIOD '+e.period+' · GROUP '+(e.group??'—')+' · '+e.block.toUpperCase()+' BLOCK</small></div><button class="close-button" id="inspector-close" aria-label="Close element card">×</button></header>'+
  '<section class="data-card"><h3>IDENTIFICATION &amp; ATOMIC PROPERTIES</h3><div class="property-grid">'+atomicRows+'</div><p class="electron-config-footnote">Electron affinity is shown as positive energy released; electron-gain enthalpy is shown with its thermodynamic sign (negative for exothermic electron addition).</p></section>'+
  covalencyMarkup+
  '<section class="data-card configuration-card"><h3>ELECTRONIC CONFIGURATION</h3>'+config+orbital+'</section>'+
  '<section class="data-card thermo-data-card"><h3>PHASE &amp; THERMODYNAMIC PROPERTIES</h3><div class="property-grid">'+phaseRows+'</div><p class="electron-config-footnote">“Not in dataset” means no value is currently supplied in the project data; it does not mean the property is physically undefined.</p>'+
  (highlights?'<div class="thermo-highlights"><h4>JEE / OLYMPIAD FLAGS</h4><div class="thermo-highlight-list">'+highlights+'</div></div>':'')+
  (examNote?'<p class="thermo-exam-note"><b>Exam note:</b> '+esc(examNote)+'</p>':'')+'</section>'+
   radiusSection+
  oxideSection+ionicSection+
  '<div class="action-row"><button class="deep" id="element-must-knows">✦ Element Must-Knows</button></div><div id="ai-output"></div><div id="chat-output"></div>';
 const card=$("#inspector");clearTimeout(previewCloseTimer);previewCloseTimer=null;card.classList.remove("closing");card.classList.add("open");positionInspector(e,tile);card.onpointerleave=()=>{if(!state.selected)hidePreview()};$("#inspector-close").onclick=()=>closeInspector();$("#element-must-knows").onclick=elementMustKnows;
}
function closeInspector(){const card=$("#inspector");if(!card)return;state.selected=null;state.preview=null;card.classList.remove("open");renderTiles();}
function restoreElementCard(){const e=state.selected||state.preview;if(e)renderInspector(e,document.querySelector('.element-tile[data-z="'+e.atomic_number+'"]'))}
function setCompareMode(active){state.compareMode=active;document.body.classList.toggle("compare-mode",active);if(active){state.selected=null;state.preview=null;$("#inspector")?.classList.remove("open");if($("#search-dock").classList.contains("expanded"))closeSearch();document.querySelectorAll(".modal:not(.hidden)").forEach(m=>m.classList.add("hidden"));}else{$("#compare-banner").classList.add("hidden");}renderTiles()}
function finishCompare(){if(state.compare.length<2)return;setCompareMode(false);renderCompare();$("#compare-modal").classList.remove("hidden");setAppRoute("/compare")}
function pickCompare(e){if(!state.compareMode||state.compare.some(x=>x.atomic_number===e.atomic_number)||state.compare.length>=5)return;state.compare.push(e);renderTiles();const n=state.compare.length;$("#compare-finish").classList.toggle("hidden",n<2);$("#compare-finish").disabled=n<2;$("#compare-banner-text").textContent=n===5?"5 elements selected — maximum reached":n+" of 5 selected · "+(5-n)+" more can be added";if(n===5)finishCompare()}
function renderCompare(){const box=$("#compare-content"),hint=$("#compare-hint"),els=state.compare;if(els.length<2){hint.textContent="Select at least two elements from the table.";box.innerHTML=els.map(e=>'<span class="element-chip">'+esc(e.symbol)+" · "+esc(e.name)+"</span>").join("");$("#compare-reset").classList.add("hidden");return}hint.textContent=els.length+" elements · side-by-side comparison";$("#compare-reset").classList.remove("hidden");const rows=[["Atomic number",e=>e.atomic_number],["Atomic mass (u)",e=>fmt(e.standard_atomic_weight,5)],["Block / period / group",e=>e.block+" / "+e.period+" / "+e.group],["Atomic radius (pm)",e=>e.atomic_radius_pm==null?"N/M":fmt(e.atomic_radius_pm,0)],["IE₁ (kJ mol⁻¹)",e=>fmt(e.first_ionization_energy_kj_mol,2)],["IE₂ (kJ mol⁻¹)",e=>fmt(e.second_ionization_energy_kj_mol,2)],["Electron affinity (kJ mol⁻¹)",e=>fmt(e.electron_affinity_kj_mol,2)],["Electronegativity",e=>fmt(e.electronegativity_pauling,2)],["Oxidation states",e=>(e.oxidation_states||[]).join(", ")||"—"],["Melting point (K)",e=>fmt(state.phaseData?.melting_points?.[e.symbol],2)],["Boiling point (K)",e=>fmt(state.phaseData?.boiling_points?.[e.symbol],2)],["Sublimation point (K)",e=>fmt(state.phaseData?.sublimation_points_1atm?.[e.symbol],2)],["Triple point (T, K / P, kPa)",e=>{const p=state.phaseData?.triple_points?.[e.symbol];return p?fmt(p.T_K,4)+" K / "+fmt(p.P_kPa,4)+" kPa":"—"}],["ΔHfus (kJ mol⁻¹)",e=>fmt(state.phaseData?.enthalpy_fusion_kj_mol?.[e.symbol],2)],["ΔHvap (kJ mol⁻¹)",e=>fmt(state.phaseData?.enthalpy_vaporization_kj_mol?.[e.symbol],2)],["ΔSfus (J mol⁻¹ K⁻¹)",e=>fmt(state.phaseData?.entropy_fusion_j_mol_k?.[e.symbol],2)],["ΔSvap (J mol⁻¹ K⁻¹)",e=>fmt(state.phaseData?.entropy_vaporization_j_mol_k?.[e.symbol],2)],["JEE / Olympiad exam note",e=>state.phaseData?.exam_notes?.[e.symbol]||"—"],["Expected configuration",e=>e.expected_electronic_configuration||"—"],["Actual configuration",e=>e.actual_electronic_configuration||"—"]];box.innerHTML='<div class="compare-table-wrap"><table class="compare-table"><thead><tr><th>PROPERTY</th>'+els.map(e=>'<th>'+esc(e.symbol)+' · '+esc(e.name)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(([label,get])=>'<tr><th>'+esc(label)+'</th>'+els.map(e=>'<td>'+esc(String(get(e)??"—"))+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>'}
function openSearch(){$("#search-dock").classList.add("expanded");renderTiles();$("#element-search").focus();updateSearchSuggestions()}
function closeSearch(){$("#search-dock").classList.remove("expanded");$("#element-search").blur();$("#element-search").value="";searchSuggestionIndex=-1;$("#search-suggestions").classList.add("hidden");renderTiles()}
function updateSearchSuggestions(){const box=$("#search-suggestions"),q=$("#element-search").value.trim().toLowerCase();if(!q){box.classList.add("hidden");box.innerHTML="";searchSuggestionIndex=-1;return}const matches=state.elements.filter(e=>[e.name,e.symbol,String(e.atomic_number)].some(v=>String(v).toLowerCase().includes(q))).slice(0,8);if(!matches.length){box.classList.add("hidden");box.innerHTML="";searchSuggestionIndex=-1;return}if(searchSuggestionIndex>=matches.length)searchSuggestionIndex=-1;box.innerHTML=matches.map((e,i)=>'<button type="button" class="search-suggestion '+(i===searchSuggestionIndex?"active":"")+'" data-z="'+e.atomic_number+'"><b>'+esc(e.symbol)+'</b><span>'+esc(e.name)+'</span><small>'+e.atomic_number+'</small></button>').join("");box.classList.remove("hidden");box.querySelectorAll("[data-z]").forEach(b=>b.onclick=()=>{const e=state.elements[Number(b.dataset.z)-1];closeSearch();if(e)selectElement(e)})}
const ROUTE_META={
 "/":{title:"Periodic Table Analyser – Interactive JEE & NCERT Chemistry Tool",description:"Explore interactive periodic trends, compare elements, study acidic, basic, amphoteric and neutral oxides, and revise chemistry for JEE, NEET and CBSE exams."},
 "/trends":{title:"Periodic Trends – JEE & NCERT Chemistry | Periodic Table Analyser",description:"Study atomic radius, ionization enthalpy, electron-gain enthalpy and electronegativity trends, including important NCERT and JEE exceptions."},
 "/definitions":{title:"Periodic Trends Definitions – CBSE & JEE Advanced Chemistry",description:"Understand effective nuclear charge, atomic and ionic radius, ionization enthalpy, electron-gain enthalpy, electronegativity and oxide character."},
 "/oxide-nature":{title:"Oxide Nature – Acidic, Basic, Amphoteric & Neutral Oxides",description:"Explore oxide formulas and classifications across the periodic table, including acidic, basic, amphoteric and neutral oxides for chemistry revision."},
 "/compare":{title:"Compare Chemical Elements – JEE & NEET Chemistry Tool",description:"Compare two to five elements by atomic radius, ionization enthalpy, electronegativity, electron configuration and oxidation states."},
 "/ask-a-doubt":{title:"Ask a Chemistry Doubt – Periodic Table Analyser",description:"Ask chemistry questions with optional element context using the Periodic Table Analyser chemistry doubt assistant."}
};
function setAppRoute(path,replace=false){
 const clean=ROUTE_META[path]?path:"/";
 if(location.pathname!==clean){const method=replace?"replaceState":"pushState";history[method]({ptaRoute:clean},"",clean);}
 const meta=ROUTE_META[clean];
 document.title=meta.title;
 const set=(selector,attribute,value)=>{const node=document.querySelector(selector);if(node)node.setAttribute(attribute,value)};
 set('meta[name="description"]',"content",meta.description);
 set('link[rel="canonical"]',"href","https://periodic-table-analyser.pages.dev"+(clean==="/"?"/":clean));
 set('meta[property="og:title"]',"content",meta.title);
 set('meta[property="og:description"]',"content",meta.description);
 set('meta[property="og:url"]',"content","https://periodic-table-analyser.pages.dev"+(clean==="/"?"/":clean));
 set('meta[name="twitter:title"]',"content",meta.title);
 set('meta[name="twitter:description"]',"content",meta.description);
}
function openRoute(path){
 document.querySelectorAll(".modal:not(.hidden),#doubt-modal:not(.hidden)").forEach(m=>{m.classList.add("hidden");m.classList.remove("open")});
 if(state.compareMode){state.compare=[];setCompareMode(false)}
 setAppRoute(path);
 if(path==="/trends")showTrends(false);
 else if(path==="/definitions"){window.PeriodicDefinitions?.open();}
 else if(path==="/oxide-nature")showOxideNature(false);
 else if(path==="/compare"){$("#compare-modal").classList.add("hidden");state.compare=[];$("#compare-finish").classList.add("hidden");$("#compare-finish").disabled=true;setCompareMode(true);$("#compare-banner-text").textContent="0 of 5 selected · select at least 2 elements";$("#compare-banner").classList.remove("hidden");}
 else if(path==="/ask-a-doubt"){state.chatHistory=[];showChat(false);}
}
function closeAppRoute(){if(location.pathname!=="/")setAppRoute("/");}
function restoreRoute(){
 const path=location.pathname.endsWith("/")&&location.pathname!=="/"?location.pathname.slice(0,-1):location.pathname;
 if(ROUTE_META[path]&&path!=="/")openRoute(path);
 else{document.querySelectorAll(".modal:not(.hidden),#doubt-modal:not(.hidden)").forEach(m=>{m.classList.add("hidden");m.classList.remove("open")});if(state.compareMode){state.compare=[];setCompareMode(false)}setAppRoute("/",true);}
}
window.addEventListener("popstate",restoreRoute);
function showTrends(updateRoute=true){if(updateRoute)setAppRoute("/trends");state.trendFilter="all";renderTrends();$("#trends-modal").classList.remove("hidden")}
function examQuickGroups(){const g=state.phaseData?.exam_high_yield_groups||{};const symbolsOf=o=>Array.isArray(o)?o:Object.keys(o||{}).map(k=>k.split("_")[0]);const combine=(...xs)=>[...new Set(xs.flatMap(symbolsOf))];return [{id:"liquids_at_298_15_K_25C",label:"Liquids at 25 °C",symbols:symbolsOf(g.liquids_at_298_15_K_25C)},{id:"liquids_at_303_15_K_30C",label:"Liquids at 30 °C",symbols:symbolsOf(g.liquids_at_303_15_K_30C)},{id:"expands_upon_freezing_negative_dP_dT_fusion_slope",label:"Expands on freezing",symbols:symbolsOf(g.expands_upon_freezing_negative_dP_dT_fusion_slope)},{id:"d_f_block_anomalies",label:"d/f-block melting anomalies",symbols:combine(g.anomalous_d_block_low_mp_half_or_full_d_subshell,g.anomalous_f_block_low_mp_divalent_metallic_state)},{id:"its90_defining_thermometric_fixed_points",label:"ITS-90 fixed points",symbols:symbolsOf(g.its90_defining_thermometric_fixed_points)},{id:"sublimation_liquid_trap",label:"Sublimation vs liquid-phase trap",symbols:combine(g.sublimes_at_1_atm_no_normal_liquid,g.common_misconception_has_normal_liquid_phase_at_1_atm)}].filter(x=>x.symbols.length)}
function renderExamQuickFilters(){const box=$("#exam-quick-filters");if(!box)return;const groups=examQuickGroups();box.innerHTML='<div class="exam-quick-heading">JEE / OLYMPIAD QUICK FILTERS</div><div class="exam-quick-chips">'+groups.map(g=>'<button type="button" data-exam-filter="'+g.id+'" class="'+(state.examFilter===g.id?"active":"")+'" aria-pressed="'+(state.examFilter===g.id?"true":"false")+'">'+esc(g.label)+' <small>'+g.symbols.length+'</small></button>').join("")+'</div><p class="exam-quick-hint">'+(state.examFilter?"Active: "+esc(groups.find(g=>g.id===state.examFilter)?.label||"Selected group")+" · click again to clear":"Select a chip to highlight its elements in the periodic table.")+'</p>';box.querySelectorAll("[data-exam-filter]").forEach(b=>b.onclick=()=>{state.examFilter=state.examFilter===b.dataset.examFilter?null:b.dataset.examFilter;const group=groups.find(g=>g.id===state.examFilter);state.examFilterSymbols=group?.symbols||[];renderExamQuickFilters();renderTiles();if(state.examFilter){$("#trends-modal").classList.add("hidden");closeAppRoute()}})}

const BOND_ENTHALPY_GROUPS=[
 {category:"Down a Group (Normal)",series:"Group 14 Single Bonds (X–X)",reason:"C–C > Si–Si > Ge–Ge > Sn–Sn: Atomic radius increases down the group, lengthening bonds and weakening orbital overlap.",rows:[["C–C",348.0,83.2],["Si–Si",297.0,71.0],["Ge–Ge",260.0,62.1],["Sn–Sn",240.0,57.4]]},
 {category:"Down a Group (Hydrides)",series:"Group 17 Hydrogen Halides (H–X)",reason:"H–F > H–Cl > H–Br > H–I: Larger halogen valence orbitals overlap poorly with hydrogen's 1s orbital.",rows:[["H–F",574.0,137.2],["H–Cl",432.0,103.3],["H–Br",363.0,86.8],["H–I",295.0,70.5]]},
 {category:"Period 2 Anomaly (Group 17)",series:"Halogen Molecules (X–X)",reason:"Cl₂ > Br₂ > F₂ > I₂: Compact 2p orbitals in F₂ cause strong lone-pair repulsion, weakening the F–F bond.",rows:[["F–F",158.8,38.0],["Cl–Cl",242.6,58.0],["Br–Br",192.8,46.1],["I–I",151.1,36.1]]},
 {category:"Period 2 Anomaly (Groups 15 & 16)",series:"Period 2 vs. Period 3 Single Bonds",reason:"P–P > N–N & S–S > O–O: Inter-electronic repulsion between lone pairs in small 2p orbitals weakens N–N and O–O.",rows:[["N–N",163.0,39.0],["P–P",201.0,48.0],["O–O",146.0,34.9],["S–S",226.0,54.0]]},
 {category:"Across a Period",series:"Carbon–Period 2 Single Bonds (C–X)",reason:"C–F > C–O > C–C > C–N: Higher electronegativity difference (Δχ) increases ionic resonance stabilization (C–N dips slightly due to N lone-pair repulsion).",rows:[["C–C",348.0,83.2],["C–N",305.0,72.9],["C–O",358.0,85.6],["C–F",485.0,115.9]]},
 {category:"Bond Multiplicity",series:"Carbon–Carbon Multiple Bonds",reason:"C≡C > C=C > C–C: Higher bond order increases shared electron density and shortens bond length.",rows:[["C–C",348.0,83.2],["C=C",614.0,146.8],["C≡C",839.0,200.5]]}
];
function renderBondEnthalpyTable(){
 const rows=BOND_ENTHALPY_GROUPS.map(group=>group.rows.map((row,index)=>'<tr>'+(index===0?'<th scope="rowgroup" rowspan="'+group.rows.length+'">'+esc(group.category)+'</th><td rowspan="'+group.rows.length+'">'+esc(group.series)+'</td>':'')+'<td class="bond-symbol">'+esc(row[0])+'</td><td class="bond-value">'+fmt(row[1],1)+'</td><td class="bond-value">'+fmt(row[2],1)+'</td>'+(index===0?'<td rowspan="'+group.rows.length+'" class="bond-reason">'+esc(group.reason)+'</td>':'')+'</tr>').join("")).join("");
 return '<section class="trend-category bond-enthalpy-section" style="--accent:var(--orange)"><h2>Bond Enthalpy (or Bond Energy) at 298 K</h2><p class="trend-definition">Mean bond dissociation enthalpies at 298 K. Values are expressed in both kJ mol⁻¹ and kcal mol⁻¹; the order and explanation summarize the principal comparison within each series.</p><div class="trend-table-wrap bond-enthalpy-wrap" role="region" aria-label="Bond enthalpy at 298 kelvin table" tabindex="0"><table class="trend-table bond-enthalpy-table"><thead><tr><th scope="col">Trend Category</th><th scope="col">Series / Comparison</th><th scope="col">Bond</th><th scope="col">kJ/mol</th><th scope="col">kcal/mol</th><th scope="col">Trend Order &amp; Primary Reason</th></tr></thead><tbody>'+rows+'</tbody></table></div></section>';
}
function renderTrends(){
 renderExamQuickFilters();
 const cats=state.trends.categories.filter(c=>state.trendFilter==="all"||c.id===state.trendFilter);
 $("#trend-filters").innerHTML='<button data-id="all">All Topics</button>'+state.trends.categories.map(c=>'<button data-id="'+esc(c.id)+'">'+esc(c.title)+'</button>').join("")+'<button data-id="bond-enthalpy">Bond Enthalpy</button>';
 $("#trend-filters").querySelectorAll("button").forEach(b=>{
  b.classList.toggle("active",b.dataset.id===state.trendFilter);
  b.onclick=()=>{state.trendFilter=b.dataset.id;renderTrends()};
 });
 $("#trend-content").innerHTML=cats.map(c=>{
  const rows=(c.anomalies||[]).map(a=>{
   const elements=(a.elements||[]).map(s=>'<button type="button" class="element-chip" data-symbol="'+esc(s)+'" aria-label="Open '+esc(s)+'">'+esc(s)+'</button>').join("");
   return '<tr><th scope="row" class="trend-table-topic">'+esc(a.title||"Periodic trend")+'</th><td class="trend-table-order">'+(a.order?esc(a.order):"—")+'</td><td>'+esc(a.explanation||"—")+'</td><td class="trend-table-trap">'+(a.exam_trap?'<b>EXAM TRAP</b><br>'+esc(a.exam_trap):"—")+'</td><td class="trend-table-elements">'+(elements||"—")+'</td></tr>';
  }).join("");
  return '<section class="trend-category" style="--accent:var(--'+esc(c.accent||"yellow")+')"><h2>'+esc(c.title)+'</h2><p class="trend-definition">'+esc(c.definition||"")+'</p><div class="trend-table-wrap" role="region" aria-label="'+esc(c.title)+' trend table" tabindex="0"><table class="trend-table"><thead><tr><th scope="col">Trend / exception</th><th scope="col">Order / sequence</th><th scope="col">Explanation</th><th scope="col">Exam trap</th><th scope="col">Elements</th></tr></thead><tbody>'+ (rows||'<tr><td colspan="5">No trend entries are available in this category.</td></tr>')+'</tbody></table></div></section>';
 }).join("")+((state.trendFilter==="all"||state.trendFilter==="bond-enthalpy")?renderBondEnthalpyTable():"");
 renderMath($("#trend-content"));
 $("#trend-content").querySelectorAll("[data-symbol]").forEach(b=>b.onclick=()=>{
  const e=state.elements.find(x=>x.symbol===b.dataset.symbol);
  $("#trends-modal").classList.add("hidden");closeAppRoute();if(e)selectElement(e);
 });
}
async function apiAsk(body){
 const response=await fetch("/api/ask",{method:"POST",headers:{"content-type":"application/json"},cache:"no-store",body:JSON.stringify(body)});
 let data;
 try{data=await response.json()}catch{throw new Error("The chemistry service returned an unreadable response. Please try again.")}
 if(!response.ok)throw new Error(data?.error||"AI request failed (HTTP "+response.status+").");
 if(typeof data?.answer!=="string"||!data.answer.trim())throw new Error("The chemistry service returned an empty answer. Please try again.");
 return data.answer.trim();
}
function inlineMarkdown(value){
 const math=[];
 let source=String(value??"").replace(/\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$|\$(?!\s)[^$\n]+?\$/g,match=>{
  const token="MATHPLACEHOLDER"+math.length+"TOKEN";
  math.push(match);
  return token;
 });
 let html=esc(source);
 html=html.replace(/\`([^\`]+)\`/g,"<code>$1</code>");
 html=html.replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\*(.+?)\*/g,"<em>$1</em>").replace(/~~(.+?)~~/g,"<del>$1</del>");
 html=html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
 html=html.replace(/MATHPLACEHOLDER(\d+)TOKEN/g,(_,n)=>math[Number(n)]);
 return html;
}
function markdown(source){
 const lines=String(source??"").replace(/\r\n?/g,"\n").split("\n"),out=[];
 let paragraph=[],listType=null,listItems=[],quote=[];
 const flushParagraph=()=>{if(paragraph.length){out.push("<p>"+inlineMarkdown(paragraph.map(line=>line.replace(/[ \t]+/g," ").trim()).join(" "))+"</p>");paragraph=[]}};
 const flushList=()=>{if(listItems.length){const tag=listType==="ol"?"ol":"ul";out.push("<"+tag+">"+listItems.map(x=>"<li>"+inlineMarkdown(x)+"</li>").join("")+"</"+tag+">");listItems=[];listType=null}};
 const flushQuote=()=>{if(quote.length){out.push("<blockquote>"+quote.map(x=>"<p>"+inlineMarkdown(x)+"</p>").join("")+"</blockquote>");quote=[]}};
 for(let i=0;i<lines.length;i++){
  const line=lines[i],trim=line.trim();
  if(/^\`\`\`/.test(trim)){
   flushParagraph();flushList();flushQuote();const lang=trim.slice(3).trim();let code=[];
   while(i+1<lines.length&&!/^\`\`\`/.test(lines[i+1].trim()))code.push(lines[++i]);
   if(i+1<lines.length)i++;
   out.push('<pre><code'+(lang?' class="language-'+esc(lang)+'"':'')+'>'+esc(code.join("\n"))+'</code></pre>');continue;
  }
  if(!trim){flushParagraph();flushList();flushQuote();continue}
  if(/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)){flushParagraph();flushList();flushQuote();out.push("<hr>");continue}
  const heading=trim.match(/^(#{1,6})\s+(.+)$/);
  if(heading){flushParagraph();flushList();flushQuote();const level=heading[1].length;out.push("<h"+level+">"+inlineMarkdown(heading[2])+"</h"+level+">");continue}
  if(/^>\s?/.test(trim)){flushParagraph();flushList();quote.push(trim.replace(/^>\s?/,""));continue}else flushQuote();
  const item=trim.match(/^([-+*])\s+(.+)$/)||trim.match(/^\d+[.)]\s+(.+)$/);
  if(item){flushParagraph();const type=/^\d/.test(trim)?"ol":"ul";if(listType&&listType!==type)flushList();listType=type;listItems.push(item[item.length-1]);continue}else flushList();
  if(trim.includes("|")&&i+1<lines.length&&/^\s*\|?\s*:?-{3,}/.test(lines[i+1])){
   flushParagraph();flushQuote();const cells=row=>row.trim().replace(/^\|/,"").replace(/\|$/,"").split("|").map(x=>x.trim());
   const headers=cells(trim);i++;const body=[];
   while(i+1<lines.length&&lines[i+1].includes("|")&&lines[i+1].trim())body.push(cells(lines[++i]));
   out.push("<div class=\"md-table-wrap\"><table><thead><tr>"+headers.map(x=>"<th>"+inlineMarkdown(x)+"</th>").join("")+"</tr></thead><tbody>"+body.map(r=>"<tr>"+headers.map((_,n)=>"<td>"+inlineMarkdown(r[n]||"")+"</td>").join("")+"</tr>").join("")+"</tbody></table></div>");continue;
  }
  paragraph.push(trim);
 }
 flushParagraph();flushList();flushQuote();return out.join("");
}
function renderMath(container){
 if(!container)return;
 if(typeof window.renderMathInElement!=="function"){
  console.error("KaTeX auto-render is unavailable. Check the KaTeX script request and load order.");
  return;
 }
 try{
  window.renderMathInElement(container,{
   delimiters:[
    {left:"$$",right:"$$",display:true},
    {left:"\\[",right:"\\]",display:true},
    {left:"\\(",right:"\\)",display:false},
    {left:"$",right:"$",display:false}
   ],
   throwOnError:false,
   strict:"ignore",
   ignoredTags:["script","noscript","style","textarea","pre","code"]
  });
 }catch(error){console.error("KaTeX rendering failed:",error);}
}
async function elementMustKnows(){const e=state.preview||state.selected;if(!e)return;const key="pt-analyser-must-knows-v1:"+e.symbol,old=localStorage.getItem(key);$("#ai-output").innerHTML='<div class="analysis-card">Finding the most interesting things about '+esc(e.name)+'…</div>';if(old){$("#ai-output").innerHTML='<div class="analysis-card">'+markdown(old)+'</div>';renderMath($("#ai-output"));return}try{const answer=await apiAsk({mode:"must_knows",elementData:e});localStorage.setItem(key,answer);$("#ai-output").innerHTML='<div class="analysis-card">'+markdown(answer)+'</div>';renderMath($("#ai-output"))}catch(err){$("#ai-output").innerHTML='<div class="analysis-card">'+esc(err.message)+'</div>'}}
function closeDoubt(){closeAppRoute();$("#doubt-modal").classList.remove("open");$("#doubt-modal").classList.add("hidden")}function showChat(updateRoute=true){if(updateRoute)setAppRoute("/ask-a-doubt");const e=state.selected||state.preview;$("#doubt-context").textContent=e?"Currently discussing "+e.name+" ("+e.symbol+", Z = "+e.atomic_number+"). You can also ask a general chemistry question.":"No element selected. Ask a general chemistry question, or select an element first.";$("#doubt-output").innerHTML='<section class="chat-box"><h3>DOUBT MODE</h3><div class="chat-log" id="chat-log" aria-live="polite"></div><form class="chat-form" id="chat-form"><input id="chat-question" placeholder="Ask your chemistry doubt…" required autocomplete="off"><button type="submit">Send</button></form></section>';$("#doubt-modal").classList.remove("hidden");$("#doubt-modal").classList.add("open");$("#chat-form").onsubmit=sendChat;requestAnimationFrame(()=>$("#chat-question")?.focus())}
async function sendChat(ev){
 ev.preventDefault();
 const input=$("#chat-question"),form=$("#chat-form"),log=$("#chat-log");
 const q=input?.value.trim();
 if(!q||!form||!log)return;
 const sendButton=form.querySelector('button[type="submit"]');
 input.value="";
 if(sendButton)sendButton.disabled=true;
 const pendingId="chat-pending-"+Date.now();
 log.insertAdjacentHTML("beforeend",'<p class="chat-user-message"><b>You:</b> '+esc(q)+'</p><div class="chat-assistant-message" id="'+pendingId+'"><p class="chat-thinking">Thinking…</p></div>');
 const previousHistory=state.chatHistory.slice(-8);
 requestAnimationFrame(()=>{log.scrollTop=log.scrollHeight});
 try{
  const answer=await apiAsk({mode:"doubt",elementData:state.selected||state.preview||null,userDoubt:q,chatHistory:previousHistory});
  state.chatHistory.push({role:"user",content:q},{role:"assistant",content:answer});
  const pending=document.getElementById(pendingId);
  if(pending){pending.innerHTML=markdown(answer);renderMath(pending);}
 }catch(err){
  const pending=document.getElementById(pendingId);
  if(pending)pending.textContent=err?.message||"Unable to retrieve an answer. Please try again.";
 }finally{
  if(sendButton)sendButton.disabled=false;
  requestAnimationFrame(()=>{const current=$("#chat-log");if(current)current.scrollTop=current.scrollHeight;});
 }
}
function updateMode(direction=1){if(state.compareMode)return;const i=MODE_CYCLE.findIndex(m=>m.id===state.propertyMode),next=MODE_CYCLE[(i+direction+MODE_CYCLE.length)%MODE_CYCLE.length];if(next.id==="covalency"){state.selected=null;state.preview=null;clearCovalencyDetails();cancelPreview();clearTimeout(previewCloseTimer);previewCloseTimer=null;$("#inspector")?.classList.remove("open","closing")}state.propertyMode=next.id;state.filter=next.kind==="filter"?next.filter:"all";if(next.kind==="temperature")$("#temperature-wrap")?.classList.remove("hidden");else $("#temperature-wrap")?.classList.add("hidden");renderTiles();renderHeatmapLegend()}
function renderHeatmapLegend(){
 const box=$("#heatmap-legend"),m=activeMode();
 let body='<div class="heatmap-heading"><button type="button" class="heatmap-nav-arrow" id="heatmap-back" aria-label="Previous heatmap: '+esc(MODE_CYCLE[(MODE_CYCLE.findIndex(x=>x.id===m.id)-1+MODE_CYCLE.length)%MODE_CYCLE.length].title)+'" title="Previous heatmap">‹</button><div class="heatmap-title" aria-live="polite">'+esc(m.title)+'</div><button type="button" class="heatmap-nav-arrow" id="heatmap-cycle" aria-label="Next heatmap: '+esc(MODE_CYCLE[(MODE_CYCLE.findIndex(x=>x.id===m.id)+1)%MODE_CYCLE.length].title)+'" title="Next heatmap">›</button></div>';
 if(m.kind==="temperature"){body+='<div class="phase-legend"><span><i class="solid"></i>Solid</span><span><i class="liquid"></i>Liquid</span><span><i class="gas"></i>Gas</span><span><i class="unknown"></i>Unknown</span></div><div class="heatmap-temperature"><span id="temperature-label">'+fmt(state.temperature,2)+' K</span></div>';}
 else if(m.kind==="metric"){const vals=state.elements.map(metric).filter(valid),min=vals.length?Math.min(...vals):null,max=vals.length?Math.max(...vals):null,value=v=>v==null?"N/A":metricDisplay(v,m);body+='<div class="heatmap-gradient"><span class="heatmap-unit">'+esc(m.unit||"")+'</span></div><div class="heatmap-range"><span>Min<br><b>'+value(min)+'</b></span>'+(m.id==="covalency"?'<span id="covalency-hover-values" class="covalency-hover-values" aria-live="polite"></span>':"")+'<span>Max<br><b>'+value(max)+'</b></span></div><div class="heatmap-filter-count">'+(m.id==="entropy-vaporization"?"Values outside 85–88 J mol⁻¹ K⁻¹ are flagged as Trouton-rule deviations.":"")+'</div>';if(m.id==="melting-point"||m.id==="boiling-point")body+='<div class="temperature-unit-controls" role="group" aria-label="Temperature unit">'+["K","°C","°F","°R"].map(u=>'<button type="button" data-temperature-unit="'+u+'" class="'+(state.temperatureUnit===u?"active":"")+'" aria-pressed="'+(state.temperatureUnit===u?"true":"false")+'">'+u+'</button>').join("")+'</div>';if(m.id==="aqueous-ionic-mobility")body+='<div class="heatmap-filter-count">Aqueous limiting mobility at 25 °C and infinite dilution; this is the hydrated-ion mobility dataset.</div>';if(m.id==="lattice-enthalpy")body+='<div class="heatmap-filter-count">Positive dissociation enthalpy of the listed reference compound. Values are compound-specific, not intrinsic elemental properties.</div>';if(m.id==="entropy-vaporization")body+='<div class="trouton-reference">Trouton’s Rule reference band: 85–88 J mol⁻¹ K⁻¹.</div>';}
 else {const count=state.elements.filter(e=>isFiltered(e)).length;body+='<div class="heatmap-filter-count">'+count+' / 118 elements highlighted</div>';}
 if(m.id==="ionization-enthalpy"){body+='<div class="ionization-stage-control"><label for="ionization-stage-input">STAGE</label><input id="ionization-stage-input" type="number" inputmode="numeric" min="1" max="110" step="1" maxlength="3" value="'+state.ionizationStage+'" aria-label="Ionization enthalpy stage, 1 to 110"></div>'}
  if(m.id==="atomic-radius"){body+='<div class="radius-type-controls" role="group" aria-label="Atomic radius mode">'+RADIUS_TYPES.map(item=>'<button type="button" data-radius-type="'+item[0]+'" class="'+(state.radiusType===item[0]?"active":"")+'" aria-pressed="'+(state.radiusType===item[0]?"true":"false")+'">'+item[1]+'</button>').join("")+'</div><p class="radius-source-note">Standard values follow the assigned radius convention.</p>';}
 box.classList.remove("hidden");box.innerHTML=body;$("#heatmap-cycle").onclick=()=>updateMode(1);$("#heatmap-back").onclick=()=>updateMode(-1);
 const stageInput=$("#ionization-stage-input");if(stageInput)stageInput.onchange=()=>{const n=Number(stageInput.value);if(!Number.isInteger(n)||n<1||n>110){stageInput.value=state.ionizationStage;return}state.ionizationStage=n;renderTiles();renderHeatmapLegend()};
  box.querySelectorAll("[data-radius-type]").forEach(button=>button.onclick=()=>{if(state.compareMode)return;state.radiusType=button.dataset.radiusType;renderTiles();renderHeatmapLegend();restoreElementCard()});
 box.querySelectorAll("[data-temperature-unit]").forEach(button=>button.onclick=()=>{state.temperatureUnit=button.dataset.temperatureUnit;renderTiles();renderHeatmapLegend()});
}
const EXTRA_DEFINITIONS=[{id:"effective-nuclear-charge",title:"Effective Nuclear Charge (Zeff)",definition:"Effective nuclear charge is the net positive charge experienced by an electron after shielding by other electrons. A useful approximation is Zeff = Z − σ, where Z is nuclear charge and σ is the shielding constant.",direction:"→ Across a period: generally increases. ↓ Down a group: nuclear charge and shielding both increase; the valence-shell Zeff changes less regularly and depends on subshell and shielding.",anomalies:[{title:"Why periodic properties change",order:"Zeff = Z − σ",explanation:"Across a period, added protons are not fully cancelled by electrons entering the same principal shell. The increasing attraction contracts the valence shell and generally raises ionisation enthalpy and electronegativity.",exam_trap:"Do not treat σ as a fixed number or assume Zeff increases by exactly one for every element."}]},{id:"oxide-acid-base",title:"Oxide Character",definition:"Oxides are commonly classified as basic, acidic, amphoteric or neutral according to their reactions with acids and bases. Metallic character and oxidation state strongly influence the acid–base behaviour.",direction:"→ Across a period: oxides generally change from basic to amphoteric to acidic. ↓ Down a group: metallic character usually increases, so the oxides tend to become more basic.",anomalies:[{title:"Periodic change in oxide character",order:"Basic → Amphoteric → Acidic (general across-period pattern)",explanation:"Metallic oxides are often basic, non-metal oxides are often acidic, and some oxides such as Al2O3 and ZnO are amphoteric. Higher oxidation states of the same element often give more acidic oxides.",exam_trap:"These are trends, not absolute rules; consider the element, oxidation state and actual oxide."}]}];
function installButtonMotion(){if(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;const gs=window.gsap;if(!gs)return;const animate=(button,vars)=>{gs.killTweensOf(button);gs.to(button,{duration:.2,ease:"power3.out",...vars,overwrite:true});};document.addEventListener("pointerover",e=>{if(e.pointerType!=="mouse")return;const b=e.target.closest("button");if(b&&!b.disabled)animate(b,{y:-2,scale:1.035});});document.addEventListener("pointerout",e=>{if(e.pointerType!=="mouse")return;const b=e.target.closest("button");if(b&&!b.contains(e.relatedTarget))animate(b,{y:0,scale:1});});document.addEventListener("pointerdown",e=>{const b=e.target.closest("button");if(b&&!b.disabled)animate(b,{y:0,scale:.96,duration:.1,ease:"power2.out"});});document.addEventListener("pointerup",e=>{const b=e.target.closest("button");if(b&&!b.disabled)animate(b,{y:e.pointerType==="mouse"?-2:0,scale:e.pointerType==="mouse"?1.035:1});});document.addEventListener("pointercancel",e=>{const b=e.target.closest("button");if(b)animate(b,{y:0,scale:1});});document.addEventListener("focusin",e=>{const b=e.target.closest("button");if(b&&!b.disabled)animate(b,{y:-1,scale:1.02});});document.addEventListener("focusout",e=>{const b=e.target.closest("button");if(b)animate(b,{y:0,scale:1});});}
function bind(){
 window.addEventListener("analyser:definitions-request-close",()=>{if(location.pathname!=="/")closeAppRoute()});
 window.addEventListener("analyser:compare-elements",event=>{const wanted=[...new Set((event.detail?.symbols||[]).map(String))].slice(0,5);const picked=wanted.map(symbol=>state.elements.find(element=>element.symbol===symbol)).filter(Boolean);if(!picked.length)return;state.compare=picked;if(picked.length>=2){setCompareMode(false);renderCompare();$("#compare-modal").classList.remove("hidden");setAppRoute("/compare");}else{setAppRoute("/compare");setCompareMode(true);$("#compare-banner-text").textContent="1 of 5 selected · select at least one more element";$("#compare-finish").classList.add("hidden");$("#compare-finish").disabled=true;$("#compare-banner").classList.remove("hidden");}});
 window.addEventListener("analyser:open-heatmap",event=>{const id=event.detail?.id;const map={"atomic-radius":"atomic-radius","ionization-enthalpy":"ionization-enthalpy","electron-gain-enthalpy":"electron-gain-enthalpy","electronegativity":"electronegativity","oxide-nature":"all","melting-point":"melting-point"};if(!map[id])return;state.propertyMode=map[id];state.filter="all";renderTiles();renderHeatmapLegend();});
 restoreRoute();
 document.addEventListener("pta:temperature-change",event=>{
  if(state.propertyMode!=="temperature")return;
  const value=Number(event.detail?.temperatureK);
  if(!Number.isFinite(value))return;
  state.temperature=Math.max(0,Math.min(5869,value));
  updateTemperatureTiles();
  const label=$("#temperature-label");
  if(label)label.textContent=fmt(state.temperature,2)+" K";
 });
 const menu=$("#tool-menu"),menuToggle=$("#tool-menu-toggle");
 menuToggle.onclick=()=>{if(state.compareMode)return;const open=menu.classList.toggle("collapsed")===false;menu.setAttribute("aria-hidden",String(!open));menuToggle.setAttribute("aria-expanded",String(open));menuToggle.setAttribute("aria-label",open?"Close menu":"Open menu");menuToggle.title=open?"Close menu":"Open menu";document.body.classList.toggle("menu-open",open);};
  $("#menu-back-button").onclick=()=>{menu.classList.add("collapsed");menu.setAttribute("aria-hidden","true");menuToggle.setAttribute("aria-expanded","false");menuToggle.setAttribute("aria-label","Open menu");menuToggle.title="Open menu";document.body.classList.remove("menu-open");};
  menu.addEventListener("click",e=>{if(!e.target.closest(".tool-menu-button"))return;menu.classList.add("collapsed");menu.setAttribute("aria-hidden","true");menuToggle.setAttribute("aria-expanded","false");menuToggle.setAttribute("aria-label","Open menu");menuToggle.title="Open menu";document.body.classList.remove("menu-open");});
 document.querySelectorAll("#block-selector [data-block-filter]").forEach(button=>button.addEventListener("click",()=>{if(state.compareMode)return;state.blockFilter=button.dataset.blockFilter;document.querySelectorAll("#block-selector [data-block-filter]").forEach(b=>{const active=b.dataset.blockFilter===state.blockFilter;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});renderTiles()}));
 const invertButton=$("#theme-invert-toggle");
 const applyInvertedTheme=enabled=>{
  document.body.classList.toggle("theme-inverted",enabled);
  if(invertButton){
   invertButton.setAttribute("aria-pressed",String(enabled));
   invertButton.setAttribute("aria-label",enabled?"Restore original dark colours":"Invert all colours to light theme");
   invertButton.title=enabled?"Restore original dark colours":"Invert all colours to light theme";

  }
 };
 let invertedTheme=false;
 try{invertedTheme=localStorage.getItem("pta-inverted-theme")==="1"}catch(_){}
 applyInvertedTheme(invertedTheme);
 if(invertButton)invertButton.onclick=()=>{
  invertedTheme=!document.body.classList.contains("theme-inverted");
  applyInvertedTheme(invertedTheme);
  try{localStorage.setItem("pta-inverted-theme",invertedTheme?"1":"0")}catch(_){}
 };
 $("#search-open").onclick=()=>{if(state.compareMode)return;$("#search-dock").classList.contains("expanded")?closeSearch():openSearch()};
 $("#ask-doubt-launcher").onclick=()=>{if(state.compareMode)return;const e=state.selected||state.preview;if(e){state.selected=e;const tile=document.querySelector('.element-tile[data-z="'+e.atomic_number+'"]');renderInspector(e,tile)}state.chatHistory=[];showChat()};$("#doubt-close").onclick=closeDoubt;$("#doubt-modal").addEventListener("click",e=>{if(e.target.closest("[data-close-doubt]"))closeDoubt()});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#doubt-modal").classList.contains("hidden"))closeDoubt();if(e.key==="Escape"&&!$("#block-analysis-modal").classList.contains("hidden"))$("#block-analysis-modal").classList.add("hidden");if(e.key==="Escape"&&!$("#tool-menu").classList.contains("collapsed"))$("#tool-menu-toggle").click()});
 installButtonMotion();
 $("#element-search").oninput=()=>{searchSuggestionIndex=-1;updateSearchSuggestions();if(!state.compareMode)renderTiles()};
 $("#element-search").onkeydown=e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){const q=e.target.value.trim().toLowerCase(),matches=state.elements.filter(x=>[x.name,x.symbol,String(x.atomic_number)].some(v=>String(v).toLowerCase().includes(q))).slice(0,8);if(matches.length){e.preventDefault();searchSuggestionIndex=(searchSuggestionIndex+(e.key==="ArrowDown"?1:-1)+matches.length)%matches.length;updateSearchSuggestions()}return}if(e.key==="Enter"){const q=e.target.value.trim().toLowerCase(),matches=state.elements.filter(x=>[x.name,x.symbol,String(x.atomic_number)].some(v=>String(v).toLowerCase().includes(q))).slice(0,8),match=searchSuggestionIndex>=0?matches[searchSuggestionIndex]:state.elements.find(x=>[x.name,x.symbol,String(x.atomic_number)].some(v=>String(v).toLowerCase()===q))||matches[0];if(match){closeSearch();selectElement(match)}}};
 document.addEventListener("pointerdown",e=>{if($("#search-dock").classList.contains("expanded")&&!e.target.closest("#search-dock"))closeSearch()});
 $("#element-card-restore").onclick=()=>{if(!state.compareMode)restoreElementCard()};
 $("#compare-open").onclick=()=>{setAppRoute("/compare");state.compare=[];$("#compare-modal").classList.add("hidden");$("#compare-finish").classList.add("hidden");$("#compare-finish").disabled=true;setCompareMode(true);$("#compare-banner-text").textContent="0 of 5 selected · select at least 2 elements";$("#compare-banner").classList.remove("hidden")};
 $("#compare-cancel").onclick=()=>{state.compare=[];setCompareMode(false);closeAppRoute()};
  $("#compare-finish").onclick=finishCompare;
 $("#trends-open").onclick=showTrends;
 $("#definitions-open").onclick=()=>{setAppRoute("/definitions");window.PeriodicDefinitions?.open()};
 
 $("#oxide-nature-open").onclick=showOxideNature;
 $("#block-analysis-open").onclick=()=>{$("#block-analysis-modal").classList.remove("hidden");};
 $("#oxide-search").oninput=renderOxideNature;
 document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>{$("#"+b.dataset.close).classList.add("hidden");if(b.dataset.close==="compare-modal"){state.compare=[];setCompareMode(false)}closeAppRoute()});
 ["compare-modal","trends-modal","oxide-nature-modal","block-analysis-modal"].forEach(id=>$("#"+id).onclick=e=>{if(e.target.id===id){$("#"+id).classList.add("hidden");if(id==="compare-modal"){state.compare=[];setCompareMode(false)}closeAppRoute()}});
 $("#compare-reset").onclick=()=>{state.compare=[];setAppRoute("/compare");$("#compare-modal").classList.add("hidden");$("#compare-finish").classList.add("hidden");$("#compare-finish").disabled=true;setCompareMode(true);$("#compare-banner-text").textContent="0 of 5 selected · select at least 2 elements";$("#compare-banner").classList.remove("hidden")};
 document.addEventListener("keydown",e=>{
  const typing=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable;
  const drawerOpen=!!document.querySelector("#definitions-drawer[data-state=\"open\"]");
  if(drawerOpen)return;
  const modalOpen=!!document.querySelector(".modal:not(.hidden),#doubt-modal:not(.hidden)");
  const helpOpen=!$("#keyboard-help").classList.contains("hidden");
  const plainKey=!typing&&!state.compareMode&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!modalOpen&&!helpOpen;
  if(e.key==="?"&&!typing&&!state.compareMode&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!modalOpen){e.preventDefault();$("#keyboard-help").classList.toggle("hidden");return}
  if(e.key==="Escape"&&!$("#keyboard-help").classList.contains("hidden")){$("#keyboard-help").classList.add("hidden");return}
  if(plainKey&&e.key.toLowerCase()==="i"){e.preventDefault();$("#theme-invert-toggle").click();return}
  if(plainKey&&e.key.toLowerCase()==="b"){e.preventDefault();$("#block-analysis-modal").classList.remove("hidden");return}
  if(plainKey&&["a","s","p","d","f"].includes(e.key.toLowerCase())){e.preventDefault();state.blockFilter=e.key.toLowerCase()==="a"?"all":e.key.toLowerCase();document.querySelectorAll("#block-selector [data-block-filter]").forEach(b=>{const active=b.dataset.blockFilter===state.blockFilter;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});renderTiles();return}
  if(plainKey&&e.key.toLowerCase()==="m"){e.preventDefault();$("#tool-menu-toggle").click();return}
  if(plainKey&&e.key.toLowerCase()==="c"){e.preventDefault();$("#compare-open").click();return}
  if(plainKey&&e.key.toLowerCase()==="t"){e.preventDefault();showTrends();return}
  if(plainKey&&e.key.toLowerCase()==="g"){e.preventDefault();$("#definitions-open").click();return}
  if(plainKey&&e.key.toLowerCase()==="o"){e.preventDefault();showOxideNature();return}
  if(plainKey&&e.key.toLowerCase()==="r"){e.preventDefault();state.blockFilter="all";state.filter="all";state.propertyMode="all";state.activeCategory=null;state.hoverCategory=null;state.radiusType="standard";state.temperature=298.15;state.examFilter=null;state.examFilterSymbols=[];$("#element-search").value="";searchSuggestionIndex=-1;$("#search-suggestions").classList.add("hidden");$("#search-dock").classList.remove("expanded");$("#temperature-wrap")?.classList.add("hidden");document.querySelectorAll("#block-selector [data-block-filter]").forEach(b=>{const active=b.dataset.blockFilter==="all";b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});renderMatrix();renderTiles();renderHeatmapLegend();return}
  if(plainKey&&e.key==="Home"){e.preventDefault();state.propertyMode="all";state.filter="all";state.blockFilter="all";state.examFilter=null;state.examFilterSymbols=[];state.activeCategory=null;state.hoverCategory=null;$("#element-search").value="";$("#search-dock").classList.remove("expanded");$("#search-suggestions").classList.add("hidden");document.querySelectorAll("#block-selector [data-block-filter]").forEach(b=>{const active=b.dataset.blockFilter==="all";b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});$("#temperature-wrap")?.classList.add("hidden");renderMatrix();renderTiles();renderHeatmapLegend();return}
  if(!state.compareMode&&!typing&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&(e.key==="ArrowRight"||e.key==="ArrowLeft")&&!$("#search-dock").classList.contains("expanded")&&!modalOpen){e.preventDefault();updateMode(e.key==="ArrowRight"?1:-1);return}
  if(e.key==="/"&&!typing&&!state.compareMode&&!modalOpen){e.preventDefault();openSearch()}
  if(e.key==="Escape"){closeAppRoute();$("#keyboard-help").classList.add("hidden");$("#oxide-nature-modal").classList.add("hidden");if($("#search-dock").classList.contains("expanded"))closeSearch();document.querySelectorAll(".modal:not(.hidden)").forEach(m=>m.classList.add("hidden"));if($("#inspector").classList.contains("open"))closeInspector();state.compare=[];setCompareMode(false);const menu=$("#tool-menu"),toggle=$("#tool-menu-toggle");if(menu&&!menu.classList.contains("collapsed")){menu.classList.add("collapsed");if(toggle){toggle.setAttribute("aria-expanded","false");toggle.setAttribute("aria-label","Open menu");toggle.title="Open menu";}document.body.classList.remove("menu-open")}renderTiles()}
 });
}
function renderOxideNature(){
 const box=$("#oxide-content");if(!box)return;
 const q=($("#oxide-search")?.value||"").trim().toLowerCase();
 const categories=[["Oxides","oxides"],["Peroxides","peroxides"],["Superoxides","superoxides"],["Oxygen fluorides","oxygen_fluorides"]];
 const records=Object.entries(state.oxideNature||{}).filter(([z,e])=>[z,e.symbol,e.name,e.summary,...categories.flatMap(([,key])=>(e[key]||[]).map(o=>o.formula))].some(v=>String(v||"").toLowerCase().includes(q)));
 box.innerHTML=records.map(([z,e])=>{
  const groups=categories.filter(([,key])=>(e[key]||[]).length).map(([label,key])=>'<section class="oxide-category"><h4>'+label+'</h4><div class="oxide-formulas">'+e[key].map(o=>'<span class="oxide-chip"><code>'+esc(o.formula)+'</code><small>OS '+esc(o.os||"—")+'</small><b>'+esc(o.nature||"—")+'</b></span>').join("")+'</div></section>').join("");
  return '<article class="oxide-row"><div class="oxide-identity"><span class="oxide-z">'+esc(z)+'</span><b>'+esc(e.symbol)+'</b><span>'+esc(e.name)+'</span></div><span class="oxide-summary oxide-'+String(e.summary||"unknown").toLowerCase().replace(/[^a-z]+/g,"-")+'">'+esc(e.summary||"Unknown")+'</span>'+(groups||'<span class="oxide-empty">No compounds listed / insufficient data</span>')+'<p>'+esc(e.note||"")+'</p>'+'</article>';
 }).join("")||'<p class="oxide-empty">No matching elements.</p>';
}
function showOxideNature(updateRoute=true){if(updateRoute)setAppRoute("/oxide-nature");$("#oxide-nature-modal").classList.remove("hidden");renderOxideNature()}

function mergeStaticSources(curated){
 return curated.filter(e=>Number(e.atomic_number)>=1&&Number(e.atomic_number)<=118).map(local=>{
  const e={...local};
  e.atomic_mass=Number(local.atomic_mass??local.standard_atomic_weight);
  e.standard_atomic_weight=Number(local.standard_atomic_weight??local.atomic_mass);
  const ions=Array.isArray(local.ionization_energies_kj_mol)?local.ionization_energies_kj_mol:[];
  e.ionization_energies=ions.slice();
  for(let i=0;i<ions.length;i++)e["ie"+(i+1)]=ions[i]==null?null:Number(ions[i]);
  e.first_ionization_energy_kj_mol=ions[0]==null?null:Number(ions[0]);
  e.second_ionization_energy_kj_mol=ions[1]==null?null:Number(ions[1]);
  e.third_ionization_energy_kj_mol=ions[2]==null?null:Number(ions[2]);
  e.data_sources={curated:"Repository periodic_table.json"};
  return e;
 });
}
function normalizeThermodynamics(raw){
 if(!raw?.elements||typeof raw.elements!=="object")throw Error("Unsupported elements_states.json schema");
 const out={metadata:raw.metadata||{},elements:raw.elements,exam_high_yield_groups:raw.exam_high_yield_groups||{},melting_points:{},boiling_points:{},sublimation_points_1atm:{},triple_points:{},enthalpy_fusion_kj_mol:{},enthalpy_vaporization_kj_mol:{},entropy_fusion_j_mol_k:{},entropy_vaporization_j_mol_k:{},exam_notes:{}};
 for(const [symbol,record] of Object.entries(raw.elements)){
  const t=record.state_transition_temperatures||{};
  const liquid=typeof t.liquid==="number"&&Number.isFinite(t.liquid)?t.liquid:null;
  const gas=typeof t.gas==="number"&&Number.isFinite(t.gas)?t.gas:null;
  if(liquid!=null&&symbol!=="He")out.melting_points[symbol]=liquid;
  if(gas!=null){if(liquid==null&&record.exam_note?.toLowerCase().includes("sublim"))out.sublimation_points_1atm[symbol]=gas;else out.boiling_points[symbol]=gas;}
  out.triple_points[symbol]=record.triple_point||null;
  out.enthalpy_fusion_kj_mol[symbol]=record.enthalpy_fusion_kj_mol??null;
  out.enthalpy_vaporization_kj_mol[symbol]=record.enthalpy_vaporization_kj_mol??null;
  out.entropy_fusion_j_mol_k[symbol]=record.entropy_fusion_j_mol_k??null;
  out.entropy_vaporization_j_mol_k[symbol]=record.entropy_vaporization_j_mol_k??null;
  if(record.exam_note)out.exam_notes[symbol]=record.exam_note;
 }
 return out;
}
function normalizeOxideDataset(raw){
 const out={};
 for(const [z,record] of Object.entries(raw||{})){
  const groups={oxides:[],peroxides:[],superoxides:[],oxygen_fluorides:[]};
  for(const compound of record.oxides||[]){
   const nature=String(compound.nature||"").toLowerCase();
   const key=nature.includes("oxygen fluoride")?"oxygen_fluorides":nature.includes("superoxide")?"superoxides":nature.includes("peroxide")?"peroxides":"oxides";
   groups[key].push(compound);
  }
  out[z]={...record,...groups};
 }
 return out;
}
async function init(){
 const phaseResponse=await fetch("/data/elements_states.json");
 if(!phaseResponse.ok)throw Error("Unable to load melting, boiling and phase data ("+phaseResponse.status+").");
 state.phaseData=normalizeThermodynamics(await phaseResponse.json());
 const trendsResponse=await fetch("/data/trends.json?v=20261229-data-schema-1");
 if(!trendsResponse.ok)throw Error("Unable to load periodic-trend data ("+trendsResponse.status+").");
 let enriched=null,sourceMeta=null;
 try{
  const response=await fetch("/api/elements");
  if(response.ok){const payload=await response.json();if(Array.isArray(payload.elements)&&payload.elements.length===118){enriched=payload.elements;sourceMeta=payload.meta||null;}}
 }catch{}
 if(!enriched){
  const curatedResponse=await fetch("/data/periodic_table.json");
  if(!curatedResponse.ok)throw Error("Unable to load curated element data ("+curatedResponse.status+").");
  const curated=await curatedResponse.json();
  enriched=mergeStaticSources(curated);sourceMeta={fallback:"Local curated dataset",notice:"API enrichment unavailable; local curated data loaded."};
 }
 if(enriched.length!==118)throw Error("Expected exactly 118 element records; received "+enriched.length+".");
 state.elements=enriched;state.dataSources=sourceMeta;state.trends=await trendsResponse.json();try{const ionicResponse=await fetch("/data/ionic_properties.json");if(ionicResponse.ok){const ionicData=await ionicResponse.json();if(ionicData.elements&&Object.keys(ionicData.elements).length===118){state.ionicDataset=ionicData;state.elements.forEach(e=>{const p=ionicData.elements[String(e.atomic_number)];e.ionic_properties=p?{ion:p.ion??null,mobility_1e4:p.mobility_1e4??null,conductivity_S_cm2_mol:p.conductivity_S_cm2_mol??null,lattice_kJ_mol:p.lattice_kJ_mol??null,lattice_ref:p.lattice_ref??null,secondary_ions:Array.isArray(p.secondary_ions)?p.secondary_ions:[],data_confidence:p.data_confidence??null,hydrolysis_caveat:p.hydrolysis_caveat??null}:null})}}}catch(error){console.warn("Ionic-property data unavailable:",error)}try{const oxideResponse=await fetch("/data/oxide_nature.json?v=20261229-data-schema-1");if(oxideResponse.ok)state.oxideNature=normalizeOxideDataset(await oxideResponse.json())}catch(error){console.warn("Oxide-nature data unavailable:",error)}
 try{const covalencyResponse=await fetch("/data/covalency.json?v=20261229-covalency-1");if(!covalencyResponse.ok)throw Error("HTTP "+covalencyResponse.status);const covalencyPayload=await covalencyResponse.json();if(!Array.isArray(covalencyPayload.elements)||covalencyPayload.elements.length!==118)throw Error("Expected 118 covalency records");const covalencyByZ=new Map(covalencyPayload.elements.map(record=>[Number(record.atomic_number),record]));for(const element of enriched){const record=covalencyByZ.get(Number(element.atomic_number));if(!record||record.symbol!==element.symbol)throw Error("Covalency identity mismatch for "+element.symbol);element.covalency=record;}state.covalencyData=covalencyPayload;}catch(error){console.error("Covalency dataset unavailable:",error);state.elements.forEach(element=>{element.covalency=null});}
 /* Definitions renderer moved to definitions-drawer.js. */state.preview=null;$("#inspector").classList.remove("open");renderMatrix();renderTiles();bind();
}
init().catch(err=>{const stage=$(".right-stage");if(stage)stage.insertAdjacentHTML("afterbegin",'<div class="load-error" role="alert">Periodic table failed to load: '+esc(err.message)+'</div>');console.error("Periodic Table Analyser startup failed:",err)});