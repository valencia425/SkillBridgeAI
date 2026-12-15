import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Target, CheckCircle2, AlertCircle } from 'lucide-react'
import { careers } from '../data/careers'
import { trackActivity } from '../lib/activity'

export default function SkillGap() {
  let record=null
  try{record=JSON.parse(localStorage.getItem('skillbridge_resume_analysis')||'null')}catch{record=null}
  const selectedId=localStorage.getItem('skillbridge_target_career')||'frontend'
  const role=careers.find(r=>r.id===selectedId)||careers[0]
  useEffect(()=>{
    if(record?.structuredData) trackActivity({
      id:`skill-gap-${record.uploadedAt||'resume'}-${role.id}`,
      title:'Skill gap analysis completed',
      description:`Compared your resume with ${role.title}.`,
      href:'/skill-gap'
    })
  },[record?.uploadedAt,role.id])
  if(!record?.structuredData) return <div className="card p-8 text-center"><Target className="mx-auto text-navy-700" size={34}/><h1 className="mt-3 text-xl font-bold">Skill gap analysis</h1><p className="mt-2 text-sm text-slate-500">Upload a resume first to compare your skills with a target role.</p><Link to="/upload" className="primary-btn mt-5">Upload resume</Link></div>
  const have=new Set((record.structuredData.skills||[]).map(s=>s.toLowerCase()))
  const matched=role.skills.filter(s=>have.has(s.toLowerCase()))
  const missing=role.skills.filter(s=>!have.has(s.toLowerCase()))
  const percent=Math.round(matched.length/Math.max(role.skills.length,1)*100)
  return <div className="page-enter"><p className="eyebrow">SKILL COMPARISON</p><h1 className="page-title">Skill Gap Analysis</h1><p className="page-subtitle mb-6">Your resume skills compared with the selected career profile.</p>
    <div className="card mb-5 flex flex-wrap items-center justify-between gap-4 p-5"><div><p className="text-xs text-slate-500">TARGET CAREER</p><h2 className="mt-1 text-xl font-bold text-navy-950">{role.title}</h2></div><Link to="/careers" className="secondary-btn">Change career</Link></div>
    <div className="card mb-5 p-6"><div className="flex items-end justify-between"><div><p className="text-sm font-semibold text-navy-950">Required skill coverage</p><p className="mt-1 text-xs text-slate-500">{matched.length} of {role.skills.length} skills detected</p></div><p className="text-3xl font-bold text-navy-950">{percent}%</p></div><div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-orange-500 transition-all" style={{width:`${percent}%`}}/></div></div>
    <div className="grid gap-5 md:grid-cols-2"><section className="card p-5"><h3 className="mb-4 flex items-center gap-2 font-semibold text-navy-950"><CheckCircle2 className="text-emerald-600" size={18}/>Matched skills ({matched.length})</h3>{matched.length?matched.map(s=><p key={s} className="border-b border-slate-100 py-2 text-sm text-slate-700">{s}</p>):<p className="text-sm text-slate-500">No required skills detected yet.</p>}</section><section className="card p-5"><h3 className="mb-4 flex items-center gap-2 font-semibold text-navy-950"><AlertCircle className="text-amber-600" size={18}/>Skills to develop ({missing.length})</h3>{missing.length?missing.map(s=><p key={s} className="border-b border-slate-100 py-2 text-sm text-slate-700">{s}</p>):<p className="text-sm text-slate-500">All listed role skills were detected.</p>}</section></div>
  </div>
}
