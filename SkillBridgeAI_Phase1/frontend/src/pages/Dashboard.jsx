import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Award, BookOpen, BookOpenCheck, BriefcaseBusiness, CheckCircle2, Circle, Clock3, FileText, Sparkles, Target, TrendingUp } from 'lucide-react'
import { careers } from '../data/careers'
import { readActivities } from '../lib/activity'

const roadmapTopics = [
  'Build your foundation',
  'Practice core skills',
  'Apply them in context',
  'Create a portfolio project'
]

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback))
  } catch {
    return fallback
  }
}

function relativeTime(timestamp) {
  if (!timestamp) return 'Saved activity'
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return 'Saved activity'
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString()
}

function buildActivities(record, role, progress, savedRole) {
  const stored = readActivities()
  const activities = [...stored]
  const addFallback = event => {
    if (!activities.some(item => item.id === event.id)) activities.push(event)
  }

  if (record?.uploadedAt) {
    addFallback({ id: `resume-uploaded-${record.uploadedAt}`, title: 'Resume uploaded', description: record.fileName || 'Resume file added.', href: '/analysis', timestamp: record.uploadedAt })
    addFallback({ id: `resume-analyzed-${record.uploadedAt}`, title: 'Resume analyzed', description: 'Your resume profile and ATS score are ready.', href: '/analysis', timestamp: record.uploadedAt })
  }

  if (savedRole && !activities.some(item => item.title === 'Career role selected' && item.description === role.title)) {
    addFallback({ id: `legacy-career-role-${role.id}`, title: 'Career role selected', description: role.title, href: '/careers' })
  }

  if (progress.length && !activities.some(item => item.title === 'Learning roadmap updated')) {
    addFallback({ id: `legacy-roadmap-${role.id}`, title: 'Learning roadmap updated', description: `Progress saved for ${role.title}.`, href: '/roadmap' })
  }

  return activities
    .sort((first, second) => (Date.parse(second.timestamp) || 0) - (Date.parse(first.timestamp) || 0))
    .slice(0, 6)
}

function MetricCard({ label, value, note, icon: Icon, tone, link }) {
  const card = (
    <div className="group relative h-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg">
      <span className={`absolute inset-x-0 top-0 h-1 ${tone.accent}`} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-4 text-3xl font-bold tracking-tight text-orange-700 sm:text-4xl">{value}</p>
        </div>
        <span className={`rounded-xl p-3 ${tone.icon}`}><Icon size={20} /></span>
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-500">{note}</p>
      {link && <ArrowUpRight size={15} className="absolute bottom-5 right-5 text-slate-300 transition group-hover:text-navy-700" />}
    </div>
  )

  return link ? <Link to={link} className="block h-full">{card}</Link> : card
}

function ActivityIcon({ title }) {
  if (title.includes('Resume')) return <FileText size={17} />
  if (title.includes('Career')) return <BriefcaseBusiness size={17} />
  if (title.includes('Skill gap')) return <Target size={17} />
  return <BookOpenCheck size={17} />
}

export default function Dashboard() {
  const record = readJson('skillbridge_resume_analysis', null)
  const structured = record?.structuredData
  const savedRole = localStorage.getItem('skillbridge_target_career')
  const role = careers.find(item => item.id === savedRole) || careers[0]
  const skills = Array.isArray(structured?.skills) ? structured.skills : []
  const detectedSkills = new Set(skills.map(skill => String(skill).toLowerCase()))
  const matchedSkills = role.skills.filter(skill => detectedSkills.has(skill.toLowerCase()))
  const missingSkills = role.skills.filter(skill => !detectedSkills.has(skill.toLowerCase()))
  const coverage = Math.round(matchedSkills.length / Math.max(role.skills.length, 1) * 100)
  const ats = record?.atsScore || structured?.ats || {}
  const score = Math.max(0, Math.min(100, Number(ats.score) || 0))
  const progressByPlan = readJson('skillbridge_roadmap_progress', {}) || {}
  const monthProgress = Array.isArray(progressByPlan[`${role.id}-month`]) ? progressByPlan[`${role.id}-month`] : []
  const completedTopics = roadmapTopics.filter((_, index) => monthProgress.includes(`week-${index + 1}`))
  const remainingTopics = roadmapTopics.filter(topic => !completedTopics.includes(topic))
  const currentTopic = remainingTopics[0]
  const upcomingTopics = remainingTopics.slice(1)
  const completion = Math.round(completedTopics.length / roadmapTopics.length * 100)
  const activities = buildActivities(record, role, monthProgress, savedRole)
  const name = structured?.contact?.name && structured.contact.name !== 'Candidate' ? structured.contact.name : null

  const metrics = [
    { label: 'Resume score', value: record ? `${score}%` : '—', note: 'Estimated ATS score', icon: Award, tone: { accent: 'bg-orange-500', icon: 'bg-orange-50 text-orange-700' }, link: record ? '/analysis' : '/upload' },
    { label: 'Matching role requirements', value: record ? `${coverage}%` : '—', note: record ? `${matchedSkills.length} of ${role.skills.length} skills match ${role.title}` : 'Upload a resume to compare with your target role', icon: Target, tone: { accent: 'bg-orange-500', icon: 'bg-pink-50 text-pink-700' }, link: record ? '/skill-gap' : '/upload' },
    { label: 'Missing skills', value: record ? missingSkills.length : '—', note: 'Skills to improve for your target role', icon: TrendingUp, tone: { accent: 'bg-orange-500', icon: 'bg-yellow-50 text-amber-800' }, link: record ? '/skill-gap' : '/careers' },
    { label: 'Learning progress', value: `${completion}%`, note: `${completedTopics.length} of ${roadmapTopics.length} monthly milestones completed`, icon: BookOpen, tone: { accent: 'bg-orange-500', icon: 'bg-pink-50 text-pink-700' }, link: '/roadmap' }
  ]

  return (
    <div className="page-enter">
      <section className="relative mb-6 overflow-hidden rounded-3xl border border-orange-100 bg-gradient-to-br from-[#FFF9F5] via-pink-50 to-yellow-50 p-6 text-navy-950 shadow-soft sm:p-8 lg:p-9">
        <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border-[36px] border-pink-200/50" />
        <div className="pointer-events-none absolute -bottom-28 right-40 h-56 w-56 rounded-full bg-yellow-200/50 blur-2xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-orange-500 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.18em] text-white"><Sparkles size={14} /> Your career workspace</p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Welcome <span className="text-orange-600">back</span>{name ? `, ${name}` : ''}</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">Keep building momentum. Here’s a clear view of your resume, your fit for <span className="font-semibold text-orange-700">{role.title}</span>, and what to focus on next.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to={record ? '/analysis' : '/upload'} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700">{record ? 'View resume' : 'Analyze resume'} <ArrowRight size={16} /></Link>
            <Link to="/roadmap" className="inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-white/70 px-4 py-3 text-sm font-semibold text-navy-900 transition hover:bg-orange-50">Open roadmap <ArrowUpRight size={16} /></Link>
          </div>
        </div>
      </section>

      <section aria-label="Key performance cards" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(metric => <MetricCard key={metric.label} {...metric} />)}
      </section>

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[1.05fr_.95fr]">
        <section className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="eyebrow">ROLE FIT</p><h2 className="mt-1 text-lg font-bold text-navy-950">Skills overview</h2><p className="mt-1 text-xs text-slate-500">{record ? `${matchedSkills.length} of ${role.skills.length} required skills detected for ${role.title}` : `Core requirements for ${role.title}`}</p></div>
            {record && <Link to="/skill-gap" className="secondary-btn px-3 py-2 text-xs">Full analysis <ArrowRight size={14} /></Link>}
          </div>
          {!record && <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/70 p-4"><p className="text-sm font-semibold text-navy-900">See how your skills compare</p><p className="mt-1 text-xs leading-5 text-slate-600">Analyze your resume to identify matching skills and the most valuable areas to improve.</p><Link to="/upload" className="primary-btn mt-3 px-4 py-2.5 text-xs">Upload resume <ArrowRight size={14} /></Link></div>}
          <div className="mt-5 space-y-3">
            {role.skills.map(skill => {
              const isMatched = detectedSkills.has(skill.toLowerCase())
              return (
                <div key={skill} className="flex items-center gap-3">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isMatched ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>{isMatched ? <CheckCircle2 size={17} /> : <Circle size={16} />}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-slate-700">{skill}</span><span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-100"><span className={`block h-full rounded-full ${isMatched ? 'w-full bg-emerald-500' : 'w-[12%] bg-slate-300'}`} /></span></span>
                  <span className={`shrink-0 text-[11px] font-semibold ${isMatched ? 'text-emerald-700' : 'text-slate-400'}`}>{isMatched ? 'Matched' : record ? 'To improve' : 'Required'}</span>
                </div>
              )
            })}
          </div>
          {skills.length > 0 && <div className="mt-5 border-t border-slate-100 pt-4"><p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Other resume skills</p><div className="flex flex-wrap gap-1.5">{skills.filter(skill => !role.skills.some(required => required.toLowerCase() === String(skill).toLowerCase())).slice(0, 8).map(skill => <span key={skill} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">{skill}</span>)}</div></div>}
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div><p className="eyebrow">YOUR NEXT MILESTONES</p><h2 className="mt-1 text-lg font-bold text-navy-950">Learning roadmap progress</h2><p className="mt-1 text-xs text-slate-500">A monthly plan for {role.title}</p></div>
            <Link to="/roadmap" aria-label="Open learning roadmap" className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:border-navy-700 hover:text-navy-800"><ArrowUpRight size={17} /></Link>
          </div>
          <div className="mt-5 rounded-xl bg-gradient-to-r from-pink-50 to-yellow-50 p-4">
            <div className="flex items-end justify-between gap-3"><div><p className="text-xs font-medium text-slate-600">Overall completion</p><p className="mt-1 text-3xl font-bold tracking-tight text-navy-950">{completion}%</p></div><p className="text-xs font-medium text-slate-500">{completedTopics.length}/{roadmapTopics.length} topics</p></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-orange-500 transition-all" style={{ width: `${completion}%` }} /></div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-3 xl:grid-cols-1 2xl:grid-cols-3">
            <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-3.5">
              <h3 className="flex items-center gap-2 text-xs font-semibold text-amber-800"><CheckCircle2 size={15} />Completed topics <span className="ml-auto">{completedTopics.length}</span></h3>
              <ul className="mt-2 space-y-1.5">{completedTopics.length ? completedTopics.map(topic => <li key={topic} className="text-xs leading-5 text-amber-900">{topic}</li>) : <li className="text-xs text-slate-500">None completed yet</li>}</ul>
            </div>
            <div className="rounded-xl border border-pink-200 bg-pink-50 p-3.5">
              <h3 className="flex items-center gap-2 text-xs font-semibold text-pink-800"><Clock3 size={15} />Topics in progress <span className="ml-auto">{currentTopic ? 1 : 0}</span></h3>
              <p className="mt-2 text-xs leading-5 text-navy-900">{currentTopic || 'All monthly topics complete'}</p>
              {currentTopic && <p className="mt-1 text-[10px] text-slate-500">Suggested current focus</p>}
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <h3 className="flex items-center gap-2 text-xs font-semibold text-slate-700"><Circle size={14} />Upcoming topics <span className="ml-auto">{upcomingTopics.length}</span></h3>
              <ul className="mt-2 space-y-1.5">{upcomingTopics.length ? upcomingTopics.map(topic => <li key={topic} className="text-xs leading-5 text-slate-600">{topic}</li>) : <li className="text-xs text-slate-500">No upcoming topics</li>}</ul>
            </div>
          </div>
          <Link to="/roadmap" className="secondary-btn mt-4 w-full justify-center">Continue learning <ArrowRight size={14} /></Link>
        </section>
      </div>

      <section className="card mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="eyebrow">YOUR JOURNEY</p><h2 className="mt-1 text-lg font-bold text-navy-950">Recent activities</h2><p className="mt-1 text-xs text-slate-500">A timeline of your latest career progress.</p></div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-semibold text-navy-700"><Sparkles size={13} /> Saved in this browser</span>
        </div>
        {activities.length
          ? <div className="mt-5 divide-y divide-slate-100">
            {activities.map(activity => <Link key={activity.id} to={activity.href || '/dashboard'} className="group flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-navy-700 transition group-hover:bg-blue-50"><ActivityIcon title={activity.title} /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-navy-900">{activity.title}</span><span className="mt-0.5 block truncate text-xs text-slate-500">{activity.description}</span></span>
              <span className="flex shrink-0 items-center gap-1 text-[11px] text-slate-400"><Clock3 size={12} />{relativeTime(activity.timestamp)}</span>
            </Link>)}
          </div>
          : <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center"><p className="text-sm font-semibold text-slate-700">Your activity will appear here</p><p className="mt-1 text-xs text-slate-500">Upload your resume, choose a career, or start a roadmap to begin tracking progress.</p><Link to="/upload" className="primary-btn mt-4 px-4 py-2.5 text-xs">Get started <ArrowRight size={14} /></Link></div>}
      </section>
    </div>
  )
}
