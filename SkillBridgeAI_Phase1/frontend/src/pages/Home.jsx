import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles, FileSearch, Target, Route, BrainCircuit, ShieldCheck, ChartNoAxesCombined } from 'lucide-react'
import PageHeader from '../components/ui/PageHeader'

const features = [
  { icon: FileSearch, title: 'Resume intelligence', text: 'Extract skills, projects and education from your resume.' },
  { icon: Target, title: 'Skill gap analysis', text: 'Compare your current skills with real role requirements.' },
  { icon: BrainCircuit, title: 'Career recommendations', text: 'Explore career paths using explainable similarity scores.' },
  { icon: Route, title: 'Personalized roadmap', text: 'Turn missing skills into structured learning goals.' }
]

export default function Home() {
  return (
    <div className="page-enter">
      <section className="relative overflow-hidden rounded-[28px] border border-orange-100 bg-gradient-to-br from-[#FFF9F5] via-pink-50 to-yellow-50 px-6 py-12 text-navy-950 shadow-soft sm:px-10 sm:py-16">
        <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-pink-200/50 blur-3xl"/>
        <div className="pointer-events-none absolute bottom-[-130px] right-[25%] h-72 w-72 rounded-full bg-yellow-100/80 blur-3xl"/>
        <div className="relative max-w-3xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white"><Sparkles size={14}/> AI-powered career intelligence</div>
          <h1 className="text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl">Bridge the gap between <span className="bg-gradient-to-r from-orange-500 to-orange-500 bg-clip-text text-transparent">your skills</span> and your dream career.</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">Discover what you already know, identify the skills you need, and build a practical learning path toward your target IT career.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/upload" className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-orange-700">Analyze my resume <ArrowRight size={16}/></Link>
            <Link to="/careers" className="rounded-xl border border-orange-200 bg-white/60 px-5 py-3 text-sm font-semibold text-navy-900 transition hover:bg-orange-50">Explore careers</Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs text-slate-600">
            <span className="flex items-center gap-2"><ShieldCheck size={15} className="text-orange-600"/> Evidence-based suggestions</span>
            <span className="flex items-center gap-2"><ChartNoAxesCombined size={15} className="text-orange-600"/> Explainable skill insights</span>
          </div>
        </div>
      </section>

      <div className="mb-5 mt-10">
        <PageHeader eyebrow="YOUR CAREER TOOLKIT" title="Everything you need to move forward" description="A structured journey from resume understanding to a personalized learning plan."/>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {features.map(({ icon: Icon, title, text }, index) => (
          <div key={title} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft transition hover:-translate-y-1 hover:shadow-lg">
            <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${index % 3 === 1 ? 'bg-pink-50 text-pink-700' : index % 3 === 2 ? 'bg-yellow-50 text-amber-800' : 'bg-orange-50 text-orange-700'}`}><Icon size={20}/></div>
            <h3 className="font-semibold text-navy-900">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
        <p className="text-[10px] font-bold tracking-[.2em] text-orange-700">HOW IT WORKS</p>
        <h2 className="mt-2 text-xl font-bold text-navy-950">Your journey in four steps</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-4">
          {['Upload your resume', 'Understand your skills', 'Choose a career direction', 'Follow your learning roadmap'].map((step, i) => (
            <div key={step} className="flex gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-50 text-sm font-bold text-orange-700">{i+1}</span><p className="pt-1 text-sm font-medium text-slate-700">{step}</p></div>
          ))}
        </div>
      </section>
    </div>
  )
}
