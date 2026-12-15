import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpenCheck, CheckCircle2, Circle, Clock3, Layers3, Target } from 'lucide-react'
import { careers } from '../data/careers'
import { trackActivity } from '../lib/activity'

function readAnalysis() {
  try {
    return JSON.parse(localStorage.getItem('skillbridge_resume_analysis') || 'null')
  } catch {
    return null
  }
}

function createPlan(role, skills, duration) {
  const targets = skills.length ? skills : role.skills
  const planContext = `${role.title} goal: ${role.description.toLowerCase()}`

  if (duration === 'week') {
    const activity = [
      ['Set your direction', `Review the ${role.title} role and set up a workspace for your learning.`],
      ['Learn the foundations', `Study the core concepts of {skill} and make a short reference sheet.`],
      ['Practice the essentials', `Complete a focused {skill} exercise connected to your target role.`],
      ['Build a small feature', `Use {skill} to create one working part of a ${role.title} deliverable.`],
      ['Connect your skills', `Combine your target skills in a small project that demonstrates how you ${role.description.toLowerCase()}`],
      ['Review and improve', 'Test your work, fix one weakness, and document what you learned.'],
      ['Show your progress', `Polish the result and write a short project summary for your ${role.title} portfolio.`]
    ]
    return activity.map(([title, detail], index) => ({
      id: `day-${index + 1}`,
      title: `Day ${index + 1} · ${title}`,
      detail: detail.replace('{skill}', targets[(index - 1 + targets.length) % targets.length] || role.skills[0]),
      skills: index > 0 && index < 5 ? [targets[(index - 1) % targets.length] || role.skills[0]] : targets
    }))
  }

  const splitAt = Math.ceil(targets.length / 3)
  const phases = [
    { title: 'Build your foundation', detail: 'Learn the fundamentals and set up your tools.', skills: targets.slice(0, splitAt) },
    { title: 'Practice core skills', detail: 'Strengthen your next skills with guided hands-on exercises.', skills: targets.slice(splitAt, splitAt * 2) },
    { title: 'Apply them in context', detail: `Build a role-specific exercise showing how you ${role.description.toLowerCase()}`, skills: targets.slice(splitAt * 2) },
    { title: 'Create a portfolio project', detail: `Deliver and present a small project that demonstrates the ${role.title} role requirements.`, skills: targets }
  ]

  return phases.map((phase, index) => ({
    id: `week-${index + 1}`,
    title: `Week ${index + 1} · ${phase.title}`,
    detail: `${phase.detail} ${planContext}`,
    skills: phase.skills.length ? phase.skills : targets
  }))
}

export default function Roadmap() {
  const record = readAnalysis()
  const roleId = localStorage.getItem('skillbridge_target_career') || 'frontend'
  const role = careers.find(item => item.id === roleId) || careers[0]
  const detectedSkills = new Set((record?.structuredData?.skills || []).map(skill => String(skill).toLowerCase()))
  const missingSkills = role.skills.filter(skill => !detectedSkills.has(skill.toLowerCase()))
  const targetSkills = missingSkills.length ? missingSkills : role.skills
  const [duration, setDuration] = useState('month')
  const [completedPlans, setCompletedPlans] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('skillbridge_roadmap_progress') || '{}')
    } catch {
      return {}
    }
  })
  const plan = createPlan(role, targetSkills, duration)
  const storageKey = `${role.id}-${duration}`
  const completed = completedPlans[storageKey] || []
  const progress = Math.round(completed.length / plan.length * 100)

  function toggle(itemId) {
    setCompletedPlans(previous => {
      const current = previous[storageKey] || []
      const updated = current.includes(itemId) ? current.filter(id => id !== itemId) : [...current, itemId]
      const next = { ...previous, [storageKey]: updated }
      localStorage.setItem('skillbridge_roadmap_progress', JSON.stringify(next))
      trackActivity({
        id:`roadmap-${role.id}-${duration}`,
        title:'Learning roadmap updated',
        description:`${updated.includes(itemId) ? 'Completed' : 'Reopened'} ${plan.find(item => item.id === itemId)?.title || 'a milestone'} for ${role.title}.`,
        href:'/roadmap'
      })
      return next
    })
  }

  return (
    <div className="page-enter">
      <p className="eyebrow">PERSONAL LEARNING PLAN</p>
      <h1 className="page-title">Your learning roadmap</h1>
      <p className="page-subtitle mb-6">A practical plan built from your selected role and the skills it requires.</p>

      <section className="mb-5 overflow-hidden rounded-2xl border border-pink-100 bg-gradient-to-br from-orange-50 via-pink-50 to-yellow-50 p-6 text-navy-950 shadow-soft sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-orange-700"><Target size={14} /> Your target role</p>
            <h2 className="mt-3 text-2xl font-bold">{role.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{role.description} Your plan focuses on {targetSkills.join(', ')}.</p>
          </div>
          <Link to="/careers" className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white/70 px-4 py-2.5 text-sm font-semibold text-navy-900 transition hover:bg-orange-50">Change role <ArrowRight size={15} /></Link>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          {targetSkills.map(skill => <span key={skill} className="rounded-full border border-orange-100 bg-white/75 px-3 py-1.5 text-xs font-medium text-navy-800">{skill}</span>)}
        </div>
      </section>

      {!record?.structuredData && <p className="mb-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-navy-800">Upload a resume to focus this plan on your skill gaps. Until then, it covers the core skills for your selected role.</p>}
      {record?.structuredData && !missingSkills.length && <p className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800">Your resume includes all listed role skills. This plan focuses on applied practice and portfolio evidence.</p>}

      <section className="card mb-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-navy-950">Choose your learning pace</p>
            <p className="mt-1 text-xs text-slate-500">The milestones are tailored to the skills and outcomes for {role.title}.</p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1" role="group" aria-label="Roadmap duration">
            <button type="button" onClick={() => setDuration('week')} aria-pressed={duration === 'week'} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${duration === 'week' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-navy-900'}`}><Clock3 size={15} /> 1 week</button>
            <button type="button" onClick={() => setDuration('month')} aria-pressed={duration === 'month'} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${duration === 'month' ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-navy-900'}`}><Layers3 size={15} /> 1 month</button>
          </div>
        </div>
        <div className="mt-5">
          <div className="flex justify-between text-xs"><span className="font-medium text-slate-600">Plan progress</span><span className="font-bold text-navy-900">{completed.length} of {plan.length} milestones · {progress}%</span></div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${progress}%` }} /></div>
        </div>
      </section>

      <div className="space-y-4">
        {plan.map((item, index) => {
          const isComplete = completed.includes(item.id)
          return (
            <section key={item.id} className={`card overflow-hidden transition ${isComplete ? 'border-emerald-200' : ''}`}>
              <button type="button" onClick={() => toggle(item.id)} aria-pressed={isComplete} className="flex w-full items-start gap-4 p-5 text-left sm:p-6">
                <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isComplete ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-navy-700'}`}>
                  {isComplete ? <CheckCircle2 size={19} /> : <Circle size={19} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={`font-semibold ${isComplete ? 'text-slate-400 line-through' : 'text-navy-950'}`}>{item.title}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{duration === 'week' ? '1 week' : '1 month'}</span>
                  </span>
                  <span className="mt-1.5 block text-sm leading-6 text-slate-600">{item.detail}</span>
                  <span className="mt-3 flex flex-wrap gap-1.5">
                    {item.skills.map(skill => <span key={skill} className="rounded-full border border-blue-100 bg-blue-50/70 px-2.5 py-1 text-[11px] font-medium text-navy-800">{skill}</span>)}
                  </span>
                </span>
                <BookOpenCheck size={18} className="mt-1 hidden shrink-0 text-slate-300 sm:block" />
              </button>
              <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs text-slate-500 sm:px-6">{isComplete ? 'Milestone complete — select to reopen it.' : 'Select this milestone when you have completed it.'}</div>
            </section>
          )
        })}
      </div>
      <Link to="/skill-gap" className="secondary-btn mt-5">Review skill gaps</Link>
    </div>
  )
}
