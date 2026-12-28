const PUBCHEM_URL="https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON";
const EV_TO_KJ_MOL=96.4853321233;
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"public, max-age=300, s-maxage=3600"}});
const num=value=>{if(value===null||value===undefined||value==="")return null;const n=Number(value);return Number.isFinite(n)?n:null};
const put=(target,key,value)=>{if((target[key]===null||target[key]===undefined||target[key]==="")&&value!==null&&value!==undefined&&value!=="")target[key]=value};
function pubchemRows(data){const columns=data?.Table?.Columns?.Column||[];return(data?.Table?.Row||[]).map(row=>Object.fromEntries(columns.map((key,i)=>[key,row.Cell?.[i]??""])));}
function mergeElement(curated,pubchem){
 const e={...curated},p=pubchem||{};
 e.atomic_number=Number(curated.atomic_number);
 e.name=curated.name;e.symbol=curated.symbol;
 e.atomic_mass=num(curated.atomic_mass)??num(curated.standard_atomic_weight);
 e.standard_atomic_weight=num(curated.standard_atomic_weight)??num(curated.atomic_mass);
 e.group=num(curated.group);e.period=num(curated.period);e.block=curated.block;
 e.category=curated.category;
 e.standard_state_298k=curated.standard_state_298k??null;
 e.state_298k=e.standard_state_298k;
 e.actual_electronic_configuration=curated.actual_electronic_configuration??null;
 e.expected_electronic_configuration=curated.expected_electronic_configuration??null;
 if(e.electronegativity_pauling===undefined)e.electronegativity_pauling=num(p.Electronegativity);
 // Preserve curated radius values and explicit nulls exactly.
 for(const key of ["atomic_radius_pm","covalent_radius_pm","metallic_radius_pm","van_der_waals_radius_pm"])e[key]=num(curated[key]);
 e.atomic_radius_type=typeof curated.atomic_radius_type==="string"?curated.atomic_radius_type:null;
 // Successive ionisation enthalpies are stored as an ordered array in the curated dataset.
 const ions=Array.isArray(curated.ionization_energies_kj_mol)?curated.ionization_energies_kj_mol:[];
 e.ionization_energies_kj_mol=ions.slice();
 e.ionization_energies=ions.slice();
 for(let i=0;i<ions.length;i++)e["ie"+(i+1)]=ions[i]==null?null:num(ions[i]);
 e.first_ionization_energy_kj_mol=ions[0]==null?null:num(ions[0]);
 e.second_ionization_energy_kj_mol=ions[1]==null?null:num(ions[1]);
 e.third_ionization_energy_kj_mol=ions[2]==null?null:num(ions[2]);
 e.electron_affinity_kj_mol=curated.electron_affinity_kj_mol??null;
 e.electron_gain_enthalpy_kj_mol=curated.electron_gain_enthalpy_kj_mol??null;
 e.melting_point_k=curated.melting_point_k??null;
 e.boiling_point_k=curated.boiling_point_k??null;
 if(!Array.isArray(e.oxidation_states))e.oxidation_states=[];
 if(e.density_g_cm3===undefined)e.density_g_cm3=num(p.Density);
 e.data_sources={curated:"Repository JEE dataset",pubchem:p.AtomicNumber?"PubChem PUG REST Periodic Table":null};
 return e;
}
async function asset(env,path,origin){
 const response=await env.ASSETS.fetch(new Request(new URL(path,origin)));
 if(!response.ok)throw new Error("Unable to read "+path+" ("+response.status+")");
 return response.json();
}
export async function onRequestGet({request,env}){
 try{
  const curated=await asset(env,"/data/periodic_table.json",request.url);
  if(!Array.isArray(curated))return json({error:"Curated periodic-table source has an invalid structure."},502);
  let pubchem=[];
  try{const r=await fetch(PUBCHEM_URL,{headers:{"accept":"application/json"}});if(r.ok)pubchem=pubchemRows(await r.json());}catch{}
  const pByZ=new Map(pubchem.map(x=>[Number(x.AtomicNumber),x]));
  const elements=curated.filter(e=>Number(e.atomic_number)>=1&&Number(e.atomic_number)<=118).map(e=>mergeElement(e,pByZ.get(Number(e.atomic_number))));
  if(elements.length!==118)return json({error:"Expected 118 curated elements; found "+elements.length+"."},502);
  return json({elements,meta:{count:elements.length,sources:{curated:"Repository JEE dataset",pubchem:pubchem.length?PUBCHEM_URL:null},fallbacks:{pubchem:!pubchem.length},electronAffinityConvention:"Electron affinity is stored as positive energy released; electron-gain enthalpy is stored with the opposite sign."}});
 }catch(error){return json({error:"Element data loading failed: "+error.message},502);}
}
