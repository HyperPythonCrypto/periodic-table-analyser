const BOWSER_URL="https://raw.githubusercontent.com/Bowserinator/Periodic-Table-JSON/master/PeriodicTableJSON.json";
const PUBCHEM_URL="https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON";
const EV_TO_KJ_MOL=96.4853321233;
const json=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"public, max-age=3600, s-maxage=86400",...extra}});
const num=value=>{if(value===null||value===undefined||value==="")return null;const n=Number(value);return Number.isFinite(n)?n:null};
const put=(target,key,value)=>{if((target[key]===null||target[key]===undefined||target[key]==="")&&value!==null&&value!==undefined&&value!=="")target[key]=value};
function pubchemRows(data){const columns=data?.Table?.Columns?.Column||[];return(data?.Table?.Row||[]).map(row=>Object.fromEntries(columns.map((key,i)=>[key,row.Cell?.[i]??""])));}
function mergeElement(local,bowser,pubchem){
 const e={...local},b=bowser||{},p=pubchem||{};
 put(e,"atomic_mass",num(b.atomic_mass)??num(p.AtomicWeight));
 put(e,"standard_atomic_weight",num(b.atomic_mass)??num(p.AtomicWeight));
 put(e,"name",b.name||p.Name);put(e,"symbol",b.symbol||p.Symbol);
 put(e,"group",num(b.group));put(e,"period",num(b.period));put(e,"block",b.block);
 put(e,"category",b.category||p.GroupBlock);
 put(e,"standard_state_298k",b.phase||p.StandardState);put(e,"state_298k",b.phase||p.StandardState);
 put(e,"actual_electronic_configuration",b.electron_configuration_semantic||b.electron_configuration||p.ElectronConfiguration);
 put(e,"electronegativity_pauling",num(b.electronegativity_pauling)??num(p.Electronegativity));
 put(e,"atomic_radius_pm",num(p.AtomicRadius)??num(b.atomic_radii?.empirical?.[0]));
 put(e,"atomic_radius_type",p.AtomicRadius?"PubChem atomic radius":b.atomic_radii?.empirical?"Bowserinator empirical radius":e.atomic_radius_type);
 const ion=b.ionization_energies||[];
 put(e,"first_ionization_energy_kj_mol",num(ion[0])??(num(p.IonizationEnergy)!==null?num(p.IonizationEnergy)*EV_TO_KJ_MOL:null));
 put(e,"second_ionization_energy_kj_mol",num(ion[1]));
 // Bowserinator reports electron affinity in kJ mol-1, positive for exothermic attachment.
 // PubChem reports electron affinity in eV, also positive for energy released.
 const ea=num(b.electron_affinity)??(num(p.ElectronAffinity)!==null?num(p.ElectronAffinity)*EV_TO_KJ_MOL:null);
 put(e,"electron_affinity_kj_mol",ea);
 put(e,"electron_gain_enthalpy_kj_mol",ea===null?null:-ea);
 put(e,"melting_point_k",num(b.melt)??num(p.MeltingPoint));
 put(e,"boiling_point_k",num(b.boil)??num(p.BoilingPoint));
 if(!Array.isArray(e.oxidation_states)||!e.oxidation_states.length){const ox=(p.OxidationStates||"").split(",").map(x=>x.trim()).filter(Boolean);if(ox.length)e.oxidation_states=ox;}
 put(e,"density_g_cm3",num(b.density_g_cm3)??num(p.Density));
 e.data_sources={curated:"local JEE dataset",bowserinator:b.number?"Bowserinator/Periodic-Table-JSON":null,pubchem:p.AtomicNumber?"PubChem PUG REST Periodic Table":null};
 return e;
}
export async function onRequestGet({request,env}){
 const assetResponse=await env.ASSETS.fetch(new Request(new URL("/data/periodic_table.json",request.url)));
 if(!assetResponse.ok)return json({error:"Local curated element dataset is unavailable."},502);
 const local=await assetResponse.json();
 const [bowserResult,pubchemResult]=await Promise.allSettled([
  fetch(BOWSER_URL,{headers:{"accept":"application/json"}}),
  fetch(PUBCHEM_URL,{headers:{"accept":"application/json"}})
 ]);
 let bowser=[],pubchem=[];
 if(bowserResult.status==="fulfilled"&&bowserResult.value.ok){try{bowser=(await bowserResult.value.json()).elements||[]}catch{}}
 if(pubchemResult.status==="fulfilled"&&pubchemResult.value.ok){try{pubchem=pubchemRows(await pubchemResult.value.json())}catch{}}
 const bByZ=new Map(bowser.map(x=>[Number(x.number),x]));
 const pByZ=new Map(pubchem.map(x=>[Number(x.AtomicNumber),x]));
 const merged=local.map(e=>mergeElement(e,bByZ.get(Number(e.atomic_number)),pByZ.get(Number(e.atomic_number))));
 const usedBowser=bowser.length>0,usedPubchem=pubchem.length>0;
 return json({elements:merged,meta:{count:merged.length,sources:{curated:"Repository JEE dataset",bowserinator:usedBowser?BOWSER_URL:null,pubchem:usedPubchem?PUBCHEM_URL:null},fallbacks:{bowserinator:!usedBowser,pubchem:!usedPubchem},electronAffinityConvention:"Positive EA means energy released; electron-gain enthalpy is the negative of EA. PubChem eV values are converted to kJ mol-1."}});
}
