const GROQ="https://api.groq.com/openai/v1/chat/completions";
const GEMINI="https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const SYSTEM="You are a precise inorganic-chemistry tutor for NCERT and JEE Advanced. Treat supplied element JSON as the source of record for its tabulated values and configurations. Never invent a missing measurement or silently alter an electronic configuration. If a value is null, say that reliable data is unavailable; for superheavy elements distinguish predicted values from measured values. Explain configuration anomalies using orbital energy proximity, penetration, shielding, exchange energy, pairing repulsion, poor 4f/5f shielding and relativistic effects only where appropriate. Distinguish electron affinity from electron-gain enthalpy and electronegativity. State sign conventions. Explain qualitative models without pretending they are quantitative proofs. Be exam-focused and identify common traps. Do not wrap single-letter variables or labels such as (Z) and (N) in dollar-sign LaTeX; write them as ordinary text. Use LaTeX only when the entire expression is enclosed in valid delimiters: $...$ for inline mathematics and $$...$$ for display mathematics. Also accept \\(...\\) and \\[...\\]. Never output bare LaTeX commands. Never insert spaces or line breaks inside a delimited expression. Keep ordinary prose as ordinary text; do not put words or whole sentences inside math delimiters. Use examples such as $[\\text{He}]\\,2s^2\\,2p^3$ and $\\Delta_{\\text{eg}}H$. Strictly follow IUPAC & NCERT sign conventions: Electron Gain Enthalpy (ΔegH) is NEGATIVE when energy is released (exothermic, e.g., Halogens Cl > F > Br > I) and POSITIVE when energy must be supplied (endothermic, e.g., Be, Mg, N, and all Noble Gases). If the raw JSON electron affinity value uses the opposite sign convention, convert and explain it strictly using the NCERT ΔegH convention without contradicting yourself.";
const json=(x,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{"content-type":"application/json","cache-control":"no-store"}});
const FIELDS=["atomic_number","symbol","name","atomic_mass","standard_atomic_weight","category","series","group","period","block","standard_state_298k","state_298k","synthetic","electronegativity_pauling","atomic_radius_pm","atomic_radius_type","first_ionization_energy_kj_mol","second_ionization_energy_kj_mol","electron_affinity_kj_mol","electron_gain_enthalpy_kj_mol","oxidation_states","common_oxidation_states","melting_point_k","boiling_point_k","expected_electronic_configuration","actual_electronic_configuration","has_aufbau_exception","exception_categories","exception_types","summary_note","configuration_analysis","configuration_source_note","physical_data_confidence"];
function safeElement(e){if(!e||typeof e!=="object")return null;const out={};for(const k of FIELDS)if(e[k]!==undefined)out[k]=e[k];return typeof out.symbol==="string"&&typeof out.name==="string"?out:null}
export async function onRequestPost({request,env}){
 let body;try{body=await request.json()}catch{return json({error:"Invalid JSON body."},400)}
 const {mode,elementData,userDoubt,chatHistory=[]}=body||{};
 if(!["must_knows","doubt"].includes(mode))return json({error:"Unsupported mode."},400);
 const element=safeElement(elementData);if(mode==="must_knows"&&!element)return json({error:"Valid elementData is required for Element Must-Knows."},400);if(mode==="doubt"&&elementData&&!element)return json({error:"The selected element data is incomplete. Reselect the element and try again."},400);
 if(mode==="doubt"&&(!userDoubt||typeof userDoubt!=="string"||userDoubt.length>3000))return json({error:"Question is required (maximum 3000 characters)."},400);
 const comparison=safeElement(body.compareData);
 const task=mode==="must_knows"?"Create an engaging, concise, everyday-language profile titled Element Must-Knows. Use exactly five numbered sections: (1) What it looks and feels like — colour, lustre, density/weight, softness or odour only when reliably established; never invite anyone to smell or handle hazardous substances. (2) Where you actually touch or use it — 2–4 familiar real-world objects, products, infrastructure or processes, explaining what it does; distinguish the element itself from compounds and alloys containing it. (3) Why it matters (The Superpower) — its single most important practical or industrial advantage. (4) Where it comes from — commonness or rarity, principal ores/minerals and general extraction or recovery; give locations only when confident. (5) One weird party fact — one memorable, surprising, accurate fact. Write for a general reader, explain jargon briefly and be specific to this element. Use supplied data for tabulated properties. Established chemistry knowledge may support applications, minerals and history, but never invent percentages, rankings, reserves, prices, locations or dramatic numerical claims. Qualify uncertain details or omit them. For toxic, radioactive, corrosive or otherwise hazardous elements, state relevant safety context and never imply casual handling is safe. If reliable information is limited, say so rather than filling gaps with guesses.":"Answer the learner's doubt directly and at the requested level. If no element data is supplied, answer as a general chemistry tutor without assuming an element. If compareData is supplied, compare both records using only their verified fields. Do not infer unavailable values. Use concise headings and readable paragraphs. Put every equation, chemical formula with subscripts, and special mathematical symbol in valid LaTeX delimiters; never emit raw TeX or split formula characters across lines.";
 const messages=[{role:"system",content:SYSTEM+"\n"+(element?"Verified element data: "+JSON.stringify(element):"No element is selected; answer general chemistry questions without element-specific assumptions.")+(comparison?"\nSecond verified element for comparison: "+JSON.stringify(comparison):"")+"\n"+task}];
 if(mode==="must_knows")messages.push({role:"user",content:"Write the five-section Element Must-Knows profile for "+element.name+" ("+element.symbol+"). Make it interesting to a general reader without sacrificing accuracy."});
 else{
  if(Array.isArray(chatHistory))chatHistory.slice(-8).forEach(m=>{if(["user","assistant"].includes(m.role)&&typeof m.content==="string")messages.push({role:m.role,content:m.content.slice(0,3000)})});
  messages.push({role:"user",content:userDoubt});
 }
 const groqKey=(env.GROQ_API_KEY||"").trim();
 const geminiKey=(env.GEMINI_API_KEY||"").trim();
 const providers=[];
 if(groqKey)providers.push({url:GROQ,key:groqKey,model:"qwen/qwen3-32b",name:"Groq"});
 if(geminiKey)providers.push({url:GEMINI,key:geminiKey,model:"gemini-3.5-flash-lite",name:"Gemini"});
 if(!providers.length)return json({error:"Add GROQ_API_KEY or GEMINI_API_KEY in Cloudflare Pages secrets."},503);
 let lastFailure=null;
 for(const p of providers){try{
  const response=await fetch(p.url,{method:"POST",headers:{authorization:"Bearer "+p.key,"content-type":"application/json"},body:JSON.stringify({model:p.model,messages,temperature:.2,max_tokens:1600})});
  if(!response.ok){
   const raw=await response.text();
   let detail=raw;
   try{const parsed=JSON.parse(raw);detail=parsed.error?.message||parsed.message||raw}catch{}
   lastFailure={status:response.status,error:"Provider error: "+p.name+" HTTP "+response.status+": "+String(detail).slice(0,1200)};
   continue;
  }
  const data=await response.json(),answer=data.choices?.[0]?.message?.content;
  if(typeof answer==="string"&&answer.trim()){
   const cleaned=answer.trim();
   // Validate ordinary prose separately from equations: a provider that has
   // dropped lowercase 't' must not silently return visibly corrupted text.
   const prose=cleaned
    .replace(/\$\$[\s\S]*?\$\$/g," ")
    .replace(/\\\[[\s\S]*?\\\]/g," ")
    .replace(/\\\([\s\S]*?\\\)/g," ")
    .replace(/\$(?!\s)[^$\n]+?\$/g," ");
   const letterCount=(prose.match(/[a-z]/gi)||[]).length;
   const lowercaseTCount=(prose.match(/t/g)||[]).length;
   if(letterCount>=80&&lowercaseTCount/letterCount<0.006){
    lastFailure={status:502,error:"Provider returned malformed prose (lowercase-t integrity check failed)."};
    continue;
   }
   return json({answer:cleaned,provider:p.name});
  }
  lastFailure={status:502,error:"Provider error: "+p.name+" returned no answer."};
 }catch(err){lastFailure={status:502,error:"Provider error: "+p.name+" request failed: "+String(err?.message||err)};}}
 return json(lastFailure||{status:502,error:"Provider error: No provider completed the request."},lastFailure?.status||502);
}
