import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BriefcaseBusiness, Check, CheckCircle2, Search, Sparkles } from 'lucide-react'
import { careers } from '../data/careers'
import { trackActivity } from '../lib/activity'

export default function CareerSelection() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [selected, setSelected] = useState(localStorage.getItem('skillbridge_target_career') || 'frontend')
  const categories = ['All', ...new Set(careers.map(role => role.category))]
  const visible = useMemo(() => careers.filter(role =>
    (category === 'All' || role.category === category) &&
    `${role.title} ${role.skills.join(' ')}`.toLowerCase().includes(query.toLowerCase())
  ), [query, category])

  function choose(id) {
    setSelected(id)
    localStorage.setItem('skillbridge_target_career', id)
    if (selected !== id) {
      const role = careers.find(item => item.id === id)
      trackActivity({ id:`career-role-${id}-${Date.now()}`, title:'Career role selected', description:role.title, href:'/careers' })
    }
  }

  const active = careers.find(role => role.id === selected) || careers[0]

  return (
    <div className="page-enter">
      <p className="eyebrow">CAREER EXPLORER</p>
      <h1 className="page-title">Choose your career direction</h1>
      <p className="page-subtitle mb-6">Explore career paths, compare their core skills, and choose a role to build a focused learning plan.</p>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <Search size={17} className="absolute left-3 top-3 text-slate-400" />
          <input className="field pl-10" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search roles or skills" />
        </label>
        <select className="field sm:max-w-52" value={category} onChange={event => setCategory(event.target.value)} aria-label="Filter by career category">
          {categories.map(item => <option key={item}>{item}</option>)}
        </select>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_310px]">
        <div className="grid gap-4 sm:grid-cols-2">
          {visible.map(role => {
            const isSelected = selected === role.id
            return (
              <button
                key={role.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => choose(role.id)}
                className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${isSelected ? 'border-navy-700 ring-2 ring-navy-700/15' : 'border-slate-200 hover:border-blue-200'}`}
              >
                {isSelected && <span className="absolute inset-x-0 top-0 h-1 bg-orange-500" />}
                <div className="flex items-start justify-between gap-3">
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl transition ${isSelected ? 'bg-orange-500 text-white shadow-md shadow-orange-900/15' : 'bg-orange-50 text-orange-700 group-hover:bg-orange-100'}`}>
                    <BriefcaseBusiness size={20} />
                  </span>
                  {isSelected
                    ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"><CheckCircle2 size={14} /> Selected</span>
                    : <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">{role.category}</span>}
                </div>
                <h2 className="mt-4 text-base font-bold text-navy-950">{role.title}</h2>
                <p className="mt-2 min-h-10 text-sm leading-5 text-slate-600">{role.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {role.skills.slice(0, 5).map(skill => <span key={skill} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">{skill}</span>)}
                  {role.skills.length > 5 && <span className="px-1 py-1 text-[11px] text-slate-400">+{role.skills.length - 5}</span>}
                </div>
                <span className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${isSelected ? 'bg-orange-500 text-white shadow-sm' : 'border border-slate-200 bg-white text-navy-800 group-hover:border-orange-300 group-hover:bg-orange-50'}`}>
                  {isSelected ? <><Check size={15} /> Selected role</> : <>Choose this role <ArrowRight size={14} /></>}
                </span>
              </button>
            )
          })}
          {!visible.length && <div className="card col-span-full p-8 text-center"><p className="font-semibold text-navy-950">No matching roles</p><p className="mt-1 text-sm text-slate-500">Try another search term or category.</p></div>}
        </div>

        <aside className="card sticky top-24 h-fit overflow-hidden">
          <div className="border-b border-pink-100 bg-gradient-to-br from-pink-50 to-yellow-50 p-5">
            <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-orange-700"><Sparkles size={14} /> Your selected path</p>
            <h2 className="mt-3 text-xl font-bold">{active.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{active.description}</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Core role skills</p>
            <ul className="mt-3 space-y-2.5">
              {active.skills.map(skill => <li key={skill} className="flex items-center gap-2.5 text-sm text-slate-700"><CheckCircle2 size={16} className="shrink-0 text-orange-600" />{skill}</li>)}
            </ul>
            <p className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-navy-800">Your selection is saved and used to personalize your skill comparison and learning roadmap.</p>
            <Link to="/roadmap" className="primary-btn mt-4 w-full">Build my roadmap <ArrowRight size={16} /></Link>
            <Link to="/skill-gap" className="secondary-btn mt-2 w-full">Review skill gaps</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
