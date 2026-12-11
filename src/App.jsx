import {useEffect,useMemo,useState} from 'react';
import {isSupabaseConfigured,supabase} from './lib/supabase';

const GOALS={calories:2000,protein:80,carbs:250,fat:65};
const FOODS=[
{id:'oats',name:'Oats',group:'Breakfast',unit:'g',base:100,kcal:389,p:16.9,c:66.3,f:6.9},
{id:'milk',name:'Whole milk',group:'Dairy',unit:'ml',base:100,kcal:61,p:3.2,c:4.8,f:3.3},
{id:'egg',name:'Egg',group:'Protein',unit:'piece',base:1,kcal:72,p:6.3,c:.4,f:4.8},
{id:'banana',name:'Banana',group:'Fruit',unit:'piece',base:1,kcal:105,p:1.3,c:27,f:.4},
{id:'rice',name:'Cooked white rice',group:'Meals',unit:'g',base:100,kcal:130,p:2.7,c:28.2,f:.3},
{id:'dal',name:'Cooked dal',group:'Meals',unit:'g',base:100,kcal:116,p:9,c:20,f:.4},
{id:'chicken',name:'Cooked chicken breast',group:'Protein',unit:'g',base:100,kcal:165,p:31,c:0,f:3.6},
{id:'fish',name:'Cooked fish',group:'Protein',unit:'g',base:100,kcal:140,p:26,c:0,f:3.5},
{id:'chana',name:'Roasted chana',group:'Snacks',unit:'g',base:100,kcal:369,p:22,c:58,f:6},
{id:'curd',name:'Plain curd',group:'Dairy',unit:'g',base:100,kcal:98,p:3.5,c:4.7,f:5},
{id:'peanut',name:'Peanuts',group:'Snacks',unit:'g',base:100,kcal:567,p:25.8,c:16.1,f:49.2},
{id:'apple',name:'Apple',group:'Fruit',unit:'piece',base:1,kcal:95,p:.5,c:25.1,f:.3},
{id:'potato',name:'Boiled potato',group:'Vegetables',unit:'g',base:100,kcal:87,p:1.9,c:20.1,f:.1},
{id:'paneer',name:'Paneer',group:'Protein',unit:'g',base:100,kcal:265,p:18.3,c:1.2,f:20.8},
{id:'chapati',name:'Chapati',group:'Meals',unit:'piece',base:1,kcal:120,p:3.5,c:18,f:3.5},
{id:'idli',name:'Idli',group:'Breakfast',unit:'piece',base:1,kcal:58,p:2,c:12,f:.4},
{id:'dosa',name:'Plain dosa',group:'Breakfast',unit:'piece',base:1,kcal:133,p:3.5,c:18,f:5}
];
const MEALS=['Breakfast','Lunch','Snacks','Dinner'];
const calc=(f,q)=>{const x=Number(q||0)/f.base;return{calories:f.kcal*x,protein:f.p*x,carbs:f.c*x,fat:f.f*x}};
const today=()=>new Date().toISOString().slice(0,10);
const round=n=>Math.round(n);
const EMAIL_LIMIT=5;
const EMAIL_WINDOW_MS=24*60*60*1000;
const HOURLY_EMAIL_LIMIT=2;
const HOURLY_WINDOW_MS=60*60*1000;
const emailHistoryKey=email=>'ft-email-requests:'+email.trim().toLowerCase();
function getEmailRequestTimes(email,windowMs=EMAIL_WINDOW_MS){
 try{return (JSON.parse(localStorage.getItem(emailHistoryKey(email))||'[]')).filter(t=>Number.isFinite(t)&&Date.now()-t<windowMs)}
 catch{return []}
}
function getEmailLimitMessage(email){
 const hourly=getEmailRequestTimes(email,HOURLY_WINDOW_MS);
 if(hourly.length>=HOURLY_EMAIL_LIMIT){
  const unlockAt=Math.min(...hourly)+HOURLY_WINDOW_MS;
  return 'You have used both email requests tracked by this browser in the last hour. Please try again after '+new Date(unlockAt).toLocaleTimeString()+'.';
 }
 const daily=getEmailRequestTimes(email);
 if(daily.length>=EMAIL_LIMIT){
  const unlockAt=Math.min(...daily)+EMAIL_WINDOW_MS;
  return 'You have reached the limit of 5 email requests in 24 hours. Please try again after '+new Date(unlockAt).toLocaleString()+'.';
 }
 return '';
}
function recordEmailRequest(email){
 const times=getEmailRequestTimes(email);
 times.push(Date.now());
 localStorage.setItem(emailHistoryKey(email),JSON.stringify(times));
 return times;
}
function getEmailQuotaMessage(email){
 const used=getEmailRequestTimes(email,HOURLY_WINDOW_MS).length;
 const remaining=Math.max(0,HOURLY_EMAIL_LIMIT-used);
 return remaining+' email request'+(remaining===1?'':'s')+' left in this browser’s hourly tracker. Supabase’s project-wide limit is shared, so actual availability may be lower.';
}

export default function App(){
 const [theme,setTheme]=useState(()=>localStorage.getItem('ft-theme')||'light');
 const [date,setDate]=useState(today());
 const [entries,setEntries]=useState(()=>JSON.parse(localStorage.getItem('ft-entries')||'[]'));
 const [customFoods,setCustomFoods]=useState(()=>JSON.parse(localStorage.getItem('ft-custom')||'[]'));
 const [session,setSession]=useState(null),[authReady,setAuthReady]=useState(!isSupabaseConfigured),[cloudReady,setCloudReady]=useState(!isSupabaseConfigured);
 const [authMode,setAuthMode]=useState('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[authError,setAuthError]=useState(''),[authMessage,setAuthMessage]=useState(''),[verificationPending,setVerificationPending]=useState(false),[cloudError,setCloudError]=useState('');
 const [meal,setMeal]=useState('Breakfast'),[foodId,setFoodId]=useState('oats'),[qty,setQty]=useState('50'),[search,setSearch]=useState('');
 const [tab,setTab]=useState('Today'),[modal,setModal]=useState(false);
 const [custom,setCustom]=useState({name:'',unit:'g',calories:'',protein:'',carbs:'',fat:''});
 const foods=[...FOODS,...customFoods],selected=foods.find(f=>f.id===foodId)||FOODS[0];
 const matches=useMemo(()=>foods.filter(f=>(f.name+' '+f.group).toLowerCase().includes(search.toLowerCase())),[foods,search]);
 const day=entries.filter(e=>e.date===date);
 const total=day.reduce((a,e)=>({calories:a.calories+e.n.calories,protein:a.protein+e.n.protein,carbs:a.carbs+e.n.carbs,fat:a.fat+e.n.fat}),{calories:0,protein:0,carbs:0,fat:0});
 const preview=calc(selected,qty);
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('ft-theme',theme)},[theme]);
 useEffect(()=>{if(!isSupabaseConfigured)return;let alive=true;supabase.auth.getSession().then(({data})=>{if(alive){setSession(data.session);setAuthReady(true)}});const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,nextSession)=>setSession(nextSession));return()=>{alive=false;subscription.unsubscribe()}},[]);
 useEffect(()=>{if(!isSupabaseConfigured||!authReady||!session){setCloudReady(!isSupabaseConfigured||authReady);return}let alive=true;setCloudReady(false);setCloudError('');(async()=>{try{const migratedUser=localStorage.getItem('ft-migrated-user');if(!migratedUser){const localEntries=JSON.parse(localStorage.getItem('ft-entries')||'[]');const localFoods=JSON.parse(localStorage.getItem('ft-custom')||'[]');if(localEntries.length){const rows=localEntries.map(e=>({id:e.id,user_id:session.user.id,log_date:e.date,meal:e.meal,food_name:e.name,quantity:e.qty,unit:e.unit,nutrition:e.n}));const {error}=await supabase.from('food_logs').upsert(rows,{onConflict:'id'});if(error)throw error}if(localFoods.length){const rows=localFoods.map(f=>({id:f.id,user_id:session.user.id,name:f.name,unit:f.unit,base:f.base,calories:f.kcal,protein:f.p,carbs:f.c,fat:f.f}));const {error}=await supabase.from('custom_foods').upsert(rows,{onConflict:'user_id,name'});if(error)throw error}}const [{data:logs,error:logError},{data:foodsData,error:foodsError}]=await Promise.all([supabase.from('food_logs').select('*').order('created_at',{ascending:false}),supabase.from('custom_foods').select('*').order('name')]);if(logError)throw logError;if(foodsError)throw foodsError;if(!alive)return;if(!localStorage.getItem('ft-migrated-user'))localStorage.setItem('ft-migrated-user',session.user.id);setEntries((logs||[]).map(row=>({id:row.id,date:row.log_date,meal:row.meal,name:row.food_name,qty:Number(row.quantity),unit:row.unit,n:row.nutrition||{calories:0,protein:0,carbs:0,fat:0}})));setCustomFoods((foodsData||[]).map(row=>({id:row.id,name:row.name,group:'Custom',unit:row.unit,base:Number(row.base),kcal:Number(row.calories),p:Number(row.protein),c:Number(row.carbs),f:Number(row.fat)})))}catch(error){if(alive)setCloudError(error.message||'Cloud sync failed. Your local data is still available.')}finally{if(alive)setCloudReady(true)}})();return()=>{alive=false}},[session?.user?.id,authReady]);
 useEffect(()=>localStorage.setItem('ft-entries',JSON.stringify(entries)),[entries]);
 useEffect(()=>localStorage.setItem('ft-custom',JSON.stringify(customFoods)),[customFoods]);
 const pct=k=>Math.min(100,total[k]/GOALS[k]*100);
 async function add(e){e.preventDefault();if(!(Number(qty)>0))return;const entry={id:crypto.randomUUID(),date,meal,name:selected.name,qty:Number(qty),unit:selected.unit,n:preview};setEntries(a=>[entry,...a]);if(session){const {error}=await supabase.from('food_logs').insert({id:entry.id,user_id:session.user.id,log_date:entry.date,meal:entry.meal,food_name:entry.name,quantity:entry.qty,unit:entry.unit,nutrition:entry.n});if(error)setCloudError('Saved on this device; cloud save failed: '+error.message)}}
 async function saveCustom(e){e.preventDefault();if(!custom.name.trim()||!['calories','protein','carbs','fat'].every(k=>custom[k]!==''&&Number(custom[k])>=0))return;const f={id:crypto.randomUUID(),name:custom.name.trim(),group:'Custom',unit:custom.unit,base:custom.unit==='piece'?1:100,kcal:+custom.calories,p:+custom.protein,c:+custom.carbs,f:+custom.fat};setCustomFoods(a=>[...a,f]);if(session){const {error}=await supabase.from('custom_foods').upsert({id:f.id,user_id:session.user.id,name:f.name,unit:f.unit,base:f.base,calories:f.kcal,protein:f.p,carbs:f.c,fat:f.f},{onConflict:'user_id,name'});if(error)setCloudError('Saved on this device; cloud save failed: '+error.message)}setFoodId(f.id);setQty(f.unit==='piece'?'1':'100');setModal(false);setCustom({name:'',unit:'g',calories:'',protein:'',carbs:'',fat:''})}
 async function removeEntry(id){setEntries(a=>a.filter(x=>x.id!==id));if(session){const {error}=await supabase.from('food_logs').delete().eq('id',id);if(error)setCloudError('Could not sync deletion: '+error.message)}}
 async function submitAuth(e){e.preventDefault();setAuthError('');setAuthMessage('');setVerificationPending(false);if(authMode==='signup'){const limitMessage=getEmailLimitMessage(email);if(limitMessage){setVerificationPending(true);setAuthMessage(limitMessage);return}recordEmailRequest(email)}const action=authMode==='login'?supabase.auth.signInWithPassword({email,password}):supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin}});const {data,error}=await action;if(error){if(authMode==='login'&&(error.message||'').toLowerCase().includes('email not confirmed')){setVerificationPending(true);setAuthMessage('Your account exists, but your email is not verified yet. Resend the confirmation email below.');return}if((error.message||'').toLowerCase().includes('rate limit')){setAuthError('Supabase has reached its shared email-sending limit for this project. Please try again in about 1 hour. Requests made by other users may also use this shared allowance.');return}setAuthError(error.message);return}if(authMode==='signup'&&!data.session){setVerificationPending(true);setAuthMessage(getEmailLimitMessage(email)||'Account created! Check your inbox and confirm your email before signing in. '+getEmailQuotaMessage(email));}else setAuthMessage('Authentication successful.')}
 async function resendVerification(){setAuthError('');setAuthMessage('');const limitMessage=getEmailLimitMessage(email);if(limitMessage){setAuthMessage(limitMessage);return}recordEmailRequest(email);const {error}=await supabase.auth.resend({type:'signup',email,options:{emailRedirectTo:window.location.origin}});if(error){if((error.message||'').toLowerCase().includes('rate limit'))setAuthError('Supabase has reached its shared email-sending limit for this project. Please try again in about 1 hour. Requests made by other users may also use this shared allowance.');else setAuthError(error.message)}else setAuthMessage(getEmailLimitMessage(email)||'A new confirmation email has been sent. Check your inbox and Spam folder.')}
 async function signOut(){await supabase.auth.signOut();setEntries([]);setCustomFoods([])}
 if(isSupabaseConfigured&&(!authReady||session&&!cloudReady))return <div className="auth-shell"><section className="auth-card"><span className="logo">F</span><h1>FoodTrack</h1><p>{authReady?'Loading your food diary…':'Connecting securely…'}</p></section></div>;
 if(isSupabaseConfigured&&!session)return <div className="auth-shell"><form className="auth-card" onSubmit={submitAuth}><span className="logo">F</span><h1>FoodTrack</h1><p>Sign in to keep your food diary synced across devices.</p><div className="auth-tabs"><button type="button" className={authMode==='login'?'chosen':''} onClick={()=>{setAuthMode('login');setAuthError('');setAuthMessage('');setVerificationPending(false)}}>Sign in</button><button type="button" className={authMode==='signup'?'chosen':''} onClick={()=>{setAuthMode('signup');setAuthError('');setAuthMessage('');setVerificationPending(false)}}>Create account</button></div><label>EMAIL</label><input className="field" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/><label>PASSWORD</label><input className="field" type="password" minLength="6" autoComplete={authMode==='login'?'current-password':'new-password'} required value={password} onChange={e=>setPassword(e.target.value)}/>{authError&&<p className="auth-error">{authError}</p>}{authMessage&&<p className="auth-message">{authMessage}</p>}{verificationPending&&<button type="button" className="resend-button" onClick={resendVerification}>Resend verification email</button>}<button className="primary wide">{authMode==='login'?'Sign in with email':'Create account with email'}</button><small>Your nutrition data is private to your account.</small></form></div>;
 return <div className="app">
  <aside className="sidebar"><div className="brand"><span className="logo">F</span><div><b>FoodTrack</b><small>Eat well. Track simply.</small></div></div>
   <nav>{['Today','Food diary','My foods'].map(t=><button key={t} className={tab===t?'nav active':'nav'} onClick={()=>setTab(t)}>{t==='Today'?'◫':t==='Food diary'?'▤':'＋'}　{t}</button>)}</nav>
   <div className="side-bottom"><div className="tip"><b>Small steps matter.</b><p>Consistent meals help build consistent progress.</p></div>{session&&<div className="account"><small>{session.user.email}</small><button className="theme" onClick={signOut}>Sign out</button></div>}<button className="theme" onClick={()=>setTheme(theme==='light'?'dark':'light')}>{theme==='light'?'☾ Dark':'☀ Light'} mode</button></div>
  </aside>
  <main className="main">{cloudError&&<div className="sync-alert">{cloudError}</div>}{!isSupabaseConfigured&&<div className="sync-alert">Local mode: add Supabase environment variables to enable account sync.</div>}<header className="header"><div><span className="eyebrow">YOUR NUTRITION SPACE</span><h1>{tab==='Today'?'Good food, good progress.':tab}</h1><p>Keep an easy eye on what you eat each day.</p></div><label className="date"><span>TRACKING DATE</span><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label></header>
  {tab==='My foods'?<section className="panel"><div className="section-head"><div><h2>My custom foods</h2><p>Foods you have added yourself.</p></div><button className="primary" onClick={()=>setModal(true)}>＋ Add custom food</button></div>{customFoods.length?customFoods.map(f=><div className="food-row" key={f.id}><b>{f.name}</b><span>{round(f.kcal)} kcal · {f.p}g protein / {f.base} {f.unit}</span></div>):<div className="empty"><b>No custom foods yet</b><p>Add a food with nutrition values and reuse it later.</p></div>}</section>
  :<><section className="stats"><div className="calorie"><div className="stat-label">CALORIES CONSUMED <span>✳</span></div><div className="big">{round(total.calories)} <small>kcal</small></div><div className="bar"><i style={{width:pct('calories')+'%'}}/></div><div className="goal"><span>Daily goal <b>{GOALS.calories.toLocaleString()} kcal</b></span><b>{round(Math.max(0,GOALS.calories-total.calories))} left</b></div></div>
  {['protein','carbs','fat'].map(k=><div className="macro" key={k}><div className="macro-label">{k==='protein'?'Protein':k==='carbs'?'Carbohydrates':'Fat'} <span>◆</span></div><div className="macro-big">{round(total[k])}<small> / {GOALS[k]} g</small></div><div className="bar"><i style={{width:pct(k)+'%'}}/></div><small className="muted">{round(Math.max(0,GOALS[k]-total[k]))} g remaining</small></div>)}</section>
  <section className="columns"><section className="panel"><div className="section-head"><div><h2>Add food</h2><p>Log what you ate.</p></div><span className="plus">＋</span></div><form className="form" onSubmit={add}><label>MEAL</label><div className="meal-tabs">{MEALS.map(m=><button type="button" key={m} className={meal===m?'chosen':''} onClick={()=>setMeal(m)}>{m}</button>)}</div><label>FOOD ITEM</label><input className="field" placeholder="Search foods…" value={search} onChange={e=>setSearch(e.target.value)}/><select className="field" value={foodId} onChange={e=>setFoodId(e.target.value)}>{matches.map(f=><option key={f.id} value={f.id}>{f.name} · {f.group}</option>)}</select><div className="qty-row"><div><label>QUANTITY ({selected.unit})</label><input className="field" type="number" min=".1" step="any" value={qty} onChange={e=>setQty(e.target.value)}/></div><div className="energy"><small>ESTIMATED ENERGY</small><b>{round(preview.calories)} <small>kcal</small></b></div></div><div className="preview"><span>Protein <b>{preview.protein.toFixed(1)}g</b></span><span>Carbs <b>{preview.carbs.toFixed(1)}g</b></span><span>Fat <b>{preview.fat.toFixed(1)}g</b></span></div><button className="primary wide">＋ Add to food diary</button><button type="button" className="text-btn" onClick={()=>setModal(true)}>Can't find your food? Add custom food</button></form></section>
  <section className="panel"><div className="section-head"><div><h2>{tab==='Food diary'?'Food diary':"Today's food diary"}</h2><p>{day.length} items logged · {new Date(date+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'})}</p></div></div>{day.length===0?<div className="empty"><div className="emoji">🥗</div><b>Your diary is waiting</b><p>Add your first meal to see your daily nutrition here.</p></div>:MEALS.map(m=>{const rows=day.filter(e=>e.meal===m);return rows.length?<div className="meal-group" key={m}><h3>{m}</h3>{rows.map(e=><div className="entry" key={e.id}><span className="avatar">{e.name[0]}</span><div className="entry-name"><b>{e.name}</b><small>{e.qty} {e.unit}</small></div><div className="entry-kcal"><b>{round(e.n.calories)} kcal</b><small>{e.n.protein.toFixed(1)}g protein</small></div><button className="remove" onClick={()=>removeEntry(e.id)}>×</button></div>)}</div>:null})}</section></section></>}
  <footer>FoodTrack · Nutrition values are estimates and vary by brand, recipe and preparation.</footer></main>
  {modal&&<div className="backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false)}}><form className="modal" onSubmit={saveCustom}><button type="button" className="close" onClick={()=>setModal(false)}>×</button><span className="eyebrow">PERSONAL FOOD DATABASE</span><h2>Add custom food</h2><p>Enter nutrition per 100 g/ml, or per piece. You can reuse it later.</p><label>FOOD NAME</label><input className="field" required value={custom.name} placeholder="e.g. Homemade chicken gravy" onChange={e=>setCustom({...custom,name:e.target.value})}/><label>MEASUREMENT</label><select className="field" value={custom.unit} onChange={e=>setCustom({...custom,unit:e.target.value})}><option value="g">Per 100 grams</option><option value="ml">Per 100 ml</option><option value="piece">Per piece</option></select><div className="custom-grid">{['calories','protein','carbs','fat'].map(k=><div key={k}><label>{k.toUpperCase()} {k==='calories'?'(kcal)':'(g)'}</label><input className="field" required type="number" min="0" step="any" value={custom[k]} onChange={e=>setCustom({...custom,[k]:e.target.value})}/></div>)}</div><p className="note">Custom food nutrition is entered manually in this version. AI recipe estimation can be connected through a secure backend later.</p><button className="primary wide">Save custom food</button></form></div>}
 </div>
}
