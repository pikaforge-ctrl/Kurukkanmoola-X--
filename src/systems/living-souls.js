// Living Souls: deterministic identities, bounded emotional state and private wishes.
export const worshipPlaces=['temple','church','mosque']
export const wishes={
 food:{ml:'വീട്ടിൽ എല്ലാവർക്കും വിശപ്പില്ലാതെ കഴിയാൻ സാധിക്കണമേ.',en:'May my household have enough to eat.',need:'hunger'},
 rest:{ml:'കുറച്ചു സമാധാനവും വിശ്രമവും ലഭിക്കണമേ.',en:'May I find some peace and rest.',need:'fatigue'},
 company:{ml:'ഒറ്റപ്പെടാതെ നല്ല കൂട്ടുകാരെ കിട്ടണമേ.',en:'May I find good friends and companionship.',need:'lonely'},
 courage:{ml:'പ്രയാസങ്ങളെ നേരിടാനുള്ള ധൈര്യം തരണമേ.',en:'May I find the courage to face my difficulties.',need:'fear'},
 hope:{ml:'നാളെ ഇന്നേക്കാൾ നല്ല ദിവസമാകണമേ.',en:'May tomorrow be a better day.',need:'sadness'}
}
export const clampSoul=n=>Math.max(0,Math.min(100,Math.round(n)))
export function soulIdentity(id){
 let seed=2166136261
 for(const c of id)seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
 return {age:19+seed%57,worship:['temple','church','mosque',null][(seed>>>8)%4],
  sociability:25+(seed>>>16)%76,prayerHour:6+(seed%3),eveningHour:16+(seed%3)}
}
export function developEmotion(m,p){
 m.happiness=clampSoul((m.happiness??55)*.9+(.1*(100-(m.hunger??20)*.3-(m.fatigue??20)*.25-(m.lonely??20)*.35)))
 m.fear=clampSoul((m.fear??0)*.92)
 m.anger=clampSoul((m.anger??0)*.92)
 m.sadness=clampSoul((m.sadness??25)*.9+(.1*((m.lonely??20)*.65+(m.fatigue??20)*.2)))
 m.hope=clampSoul((m.hope??55)*.95+(.05*(p.profile.employment==='unemployed'?45:65)))
 return m.fear>45?'fear':m.anger>45?'anger':m.happiness>65?'happy':'calm'
}
export function wishFor(m){
 return Object.keys(wishes).reduce((best,k)=>(m[wishes[k].need]??0)>(m[wishes[best].need]??0)?k:best,'hope')
}
export function prayerWindow(profile,h){
 return !!profile.worship&&((h>=profile.prayerHour&&h<profile.prayerHour+2)||(h>=profile.eveningHour&&h<profile.eveningHour+2))
}
export function prayerTarget(p,sites,h,day,m){
 if(!prayerWindow(p.profile,h)||m.prayerDay===day)return null
 return sites[p.profile.worship]?.reduce((best,site)=>!best||Math.hypot(site.x-p.mesh.position.x,site.z-p.mesh.position.z)<Math.hypot(best.x-p.mesh.position.x,best.z-p.mesh.position.z)?site:best,null)||null
}
export function applyAnswer(m,answer){
 if(!answer||!wishes[answer.wish]||!['granted','opportunity'].includes(answer.status)||!(answer.id> (m.answerId||0)))return false
 const need=wishes[answer.wish].need
 if(answer.status==='granted'){m[need]=clampSoul((m[need]??50)-65);m.opportunity=''}
 else m.opportunity=answer.wish
 m.hope=clampSoul((m.hope??55)+25)
 m.happiness=clampSoul((m.happiness??55)+15)
 m.answerId=answer.id
 m.answerAt=Date.now()
 m.updated=m.simAt=Date.now()
 return true
}
// Opportunities are not fulfilled until an NPC actually takes the relevant action.
export function completeOpportunity(m,activity){
 const matches={food:'meal',rest:'rest',company:'chat',courage:'chat',hope:'chat'}
 if(!m.opportunity||matches[m.opportunity]!==activity)return false
 const need=wishes[m.opportunity].need
 m[need]=clampSoul((m[need]??45)-55);m.hope=clampSoul((m.hope??55)+15)
 m.opportunity='';m.answerAt=m.updated=m.simAt=Date.now();return true
}
export function converse(m,topic){
 if(topic==='encourage'){m.hope=clampSoul((m.hope??55)+8);m.trust=clampSoul((m.trust??55)+3);return 'നന്ദി. അത് കേട്ടപ്പോൾ ആശ്വാസമായി. — Thank you. That gives me some comfort.'}
 if(topic==='apologize'){m.anger=clampSoul((m.anger??0)-10);m.trust=clampSoul((m.trust??55)+5);return 'സാരമില്ല, നമുക്ക് വീണ്ടും നല്ല രീതിയിൽ തുടങ്ങാം. — Let’s make a fresh start.'}
 if(topic==='day')return m.fear>40?'ഇന്ന് അല്പം പേടിയുണ്ട്. — I’m a little frightened today.':m.hunger>65?'നല്ല വിശപ്പുണ്ട്. — I could use something to eat.':m.lonely>60?'ഇന്ന് ആരോടെങ്കിലും സംസാരിക്കണമെന്ന് തോന്നുന്നു. — I’d love some company.':'ഇന്നത്തെ ദിവസം കുഴപ്പമില്ല. — Today has been all right.'
 return 'എന്തൊക്കെയുണ്ട്? — How have you been?'
}


// Keep only four recent relationships per resident, with a persistent signed affinity.
export function meetSoul(m,id,rival=false){
 const ties=Object.entries(m.ties||{}).filter(([other])=>other!==id).slice(-3)
 const score=clampSoul((m.ties?.[id]??50)+(rival?-8:5))
 m.ties=Object.fromEntries([...ties,[id,score]])
 return score
}
