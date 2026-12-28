const PUBCHEM_URL="https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON";
const EV_TO_KJ_MOL=96.4853321233;
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"public, max-age=300, s-maxage=3600"}});
const num=value=>{if(value===null||value===undefined||value==="")return null;const n=Number(value);return Number.isFinite(n)?n:null};
const put=(target,key,value)=>{if((target[key]===null||target[key]===undefined||target[key]==="")&&value!==null&&value!==undefined&&value!=="")target[key]=value};
function pubchemRows(data){const columns=data?.Table?.Columns?.Column||[];return(data?.Table?.Row||[]).map(row=>Object.fromEntries(columns.map((key,i)=>[key,row.Cell?.[i]??""])));}
function mergeElement(curated,bowser,pubchem){
 const e={...bowser,...curated},b=bowser||{},p=pubchem||{};
 e.atomic_number=Number(curated.atomic_number??b.number);
 e.name=curated.name||b.name||p.Name;e.symbol=curated.symbol||b.symbol||p.Symbol;
 e.atomic_mass=num(curated.atomic_mass)??num(curated.standard_atomic_weight)??num(b.atomic_mass)??num(p.AtomicWeight);
 e.standard_atomic_weight=num(curated.standard_atomic_weight)??num(curated.atomic_mass)??num(b.atomic_mass)??num(p.AtomicWeight);
 e.group=num(curated.group)??num(b.group);e.period=num(curated.period)??num(b.period);e.block=curated.block||b.block;
 e.category=curated.category||b.category||p.GroupBlock;
 e.standard_state_298k=curated.standard_state_298k||curated.state_298k||b.phase||p.StandardState;
 e.state_298k=e.standard_state_298k;
 e.actual_electronic_configuration=curated.actual_electronic_configuration||b.electron_configuration_semantic||b.electron_configuration||p.ElectronConfiguration;
 put(e,"expected_electronic_configuration",b.electron_configuration_semantic||b.electron_configuration);
 put(e,"electronegativity_pauling",num(b.electronegativity_pauling)??num(p.Electronegativity));
 // Preserve the consolidated curated radius schema verbatim; explicit nulls must not be backfilled.
 for(const key of ["atomic_radius_pm","covalent_radius_pm","metallic_radius_pm","van_der_waals_radius_pm"])e[key]=num(curated[key]);
 e.atomic_radius_type=typeof curated.atomic_radius_type==="string"?curated.atomic_radius_type:null;
 const ions=b.ionization_energies||[];
 put(e,"first_ionization_energy_kj_mol",num(ions[0])??(num(p.IonizationEnergy)!==null?num(p.IonizationEnergy)*EV_TO_KJ_MOL:null));
 put(e,"second_ionization_energy_kj_mol",num(ions[1]));
 // Both datasets quote electron affinity as positive energy released; NCERT electron-gain enthalpy has the opposite sign.
 const ea=num(b.electron_affinity)??(num(p.ElectronAffinity)!==null?num(p.ElectronAffinity)*EV_TO_KJ_MOL:null);
 if(e.electron_affinity_kj_mol==null&&ea!==null)e.electron_affinity_kj_mol=ea;
 if(e.electron_gain_enthalpy_kj_mol==null&&ea!==null)e.electron_gain_enthalpy_kj_mol=-ea;
 put(e,"melting_point_k",num(b.melt)??num(p.MeltingPoint));
 put(e,"boiling_point_k",num(b.boil)??num(p.BoilingPoint));
 if(!Array.isArray(e.oxidation_states)||!e.oxidation_states.length){const ox=(p.OxidationStates||"").split(",").map(x=>x.trim()).filter(Boolean);if(ox.length)e.oxidation_states=ox;}
 put(e,"density_g_cm3",num(b.density_g_cm3)??num(p.Density));
 put(e,"shells",b.shells);
 e.data_sources={curated:"Repository JEE dataset",bowserinator:b.number?"Local Bowserinator JSON":null,pubchem:p.AtomicNumber?"PubChem PUG REST Periodic Table":null};
 return e;
}
async function asset(env,path,origin){
 const response=await env.ASSETS.fetch(new Request(new URL(path,origin)));
 if(!response.ok)throw new Error("Unable to read "+path+" ("+response.status+")");
 return response.json();
}
export async function onRequestGet({request,env}){
 try{
  const [curated,bowser]=await Promise.all([
   asset(env,"/data/periodic_table.json",request.url),
   asset(env,"/data/PeriodicTableJSON.json",request.url)
  ]);
  if(!Array.isArray(curated)||!Array.isArray(bowser?.elements))return json({error:"Periodic-table source files have an invalid structure."},502);
  const bByZ=new Map(bowser.elements.filter(x=>Number(x.number)>=1&&Number(x.number)<=118).map(x=>[Number(x.number),x]));
  let pubchem=[];
  try{const r=await fetch(PUBCHEM_URL,{headers:{"accept":"application/json"}});if(r.ok)pubchem=pubchemRows(await r.json());}catch{}
  const pByZ=new Map(pubchem.map(x=>[Number(x.AtomicNumber),x]));
  const elements=curated.filter(e=>Number(e.atomic_number)>=1&&Number(e.atomic_number)<=118).map(e=>mergeElement(e,bByZ.get(Number(e.atomic_number)),pByZ.get(Number(e.atomic_number))));
  if(elements.length!==118)return json({error:"Expected 118 curated elements; found "+elements.length+"."},502);
  return json({elements,meta:{count:elements.length,sources:{curated:"Repository JEE dataset",bowserinator:"/data/PeriodicTableJSON.json",pubchem:pubchem.length?PUBCHEM_URL:null},fallbacks:{bowserinator:false,pubchem:!pubchem.length},electronAffinityConvention:"Positive EA means energy released; electron-gain enthalpy is its negative. PubChem eV values are converted using 96.4853321233 kJ mol-1."}});
 }catch(error){return json({error:"Element data loading failed: "+error.message},502);}
}
