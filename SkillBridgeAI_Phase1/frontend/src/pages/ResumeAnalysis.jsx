import { Link } from 'react-router-dom'
import { Award, BriefcaseBusiness, Code2, FileUp, FolderKanban, GraduationCap, Github, Linkedin, Mail, Phone, UserRound } from 'lucide-react'

const skillCategories = [
  { title: 'Programming & web', skills: ['Python', 'Java', 'JavaScript', 'TypeScript', 'C++', 'C', 'HTML', 'CSS'] },
  { title: 'Frameworks & libraries', skills: ['React', 'Node.js', 'Flask', 'Django', 'FastAPI', 'Pandas', 'NumPy', 'Scikit-learn', 'TensorFlow', 'PyTorch'] },
  { title: 'Data & analytics', skills: ['SQL', 'Excel', 'Power BI', 'Tableau', 'Statistics', 'Data Science', 'Data Analysis', 'Machine Learning', 'Deep Learning', 'NLP', 'Generative AI'] },
  { title: 'Cloud, platforms & tools', skills: ['Git', 'GitHub', 'AWS', 'Azure', 'Docker', 'Kubernetes', 'Linux', 'MongoDB', 'MySQL', 'PostgreSQL', 'REST API'] },
  { title: 'Design & professional', skills: ['Figma', 'Communication', 'Problem Solving', 'Teamwork'] }
]

function groupSkills(skills = []) {
  const groups = skillCategories.map(category => ({ ...category, items: [] }))
  const other = { title: 'Other skills', items: [] }

  skills.forEach(item => {
    const skill = typeof item === 'string' ? item : item?.name || item?.skill || String(item)
    const category = groups.find(group => group.skills.some(name => name.toLowerCase() === skill.toLowerCase()))
    if (category) category.items.push(skill)
    else other.items.push(skill)
  })

  return [...groups.filter(group => group.items.length), ...(other.items.length ? [other] : [])]
}

function Panel({ title, icon: Icon, count, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-semibold text-navy-950"><Icon size={18} className="text-navy-700" />{title}</h2>
        {count !== undefined && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">{count}</span>}
      </div>
      {children}
    </section>
  )
}

function Items({ items }) {
  if (!items?.length) return <p className="rounded-xl bg-slate-50 px-3 py-3 text-sm text-slate-400">Not identified in the uploaded resume.</p>
  return (
    <ul className="space-y-2">
      {items.map((item, index) => {
        const content = typeof item === 'string' ? item : item?.name || item?.title || JSON.stringify(item)
        return <li key={`${index}-${content.slice(0, 24)}`} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-3 text-sm leading-5 text-slate-700"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" /><span>{content}</span></li>
      })}
    </ul>
  )
}

export default function ResumeAnalysis() {
  let record = null
  try {
    record = JSON.parse(localStorage.getItem('skillbridge_resume_analysis') || 'null')
  } catch {
    record = null
  }

  if (!record?.structuredData) return (
    <div className="card mx-auto max-w-2xl p-10 text-center">
      <FileUp size={36} className="mx-auto text-navy-700" />
      <h1 className="mt-4 text-xl font-bold text-navy-950">No resume analysis yet</h1>
      <p className="mt-2 text-sm text-slate-500">Upload your resume to view your candidate profile and skill insights.</p>
      <Link className="primary-btn mt-5" to="/upload">Upload resume</Link>
    </div>
  )

  const data = record.structuredData
  const contact = data.contact || {}
  const ats = record.atsScore || data.ats || {}
  const score = Math.max(0, Math.min(100, Number(ats.score) || 0))
  const skillGroups = groupSkills(data.skills)
  const entries = [
    { title: 'Education', icon: GraduationCap, items: data.education },
    { title: 'Experience', icon: BriefcaseBusiness, items: data.experience },
    { title: 'Projects', icon: FolderKanban, items: data.projects },
    { title: 'Certifications', icon: Award, items: data.certifications }
  ]

  return (
    <div className="page-enter">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">YOUR RESUME INSIGHTS</p><h1 className="page-title">Resume Analysis</h1><p className="page-subtitle">{record.fileName || 'Uploaded resume'} · Structured profile overview</p></div>
        <Link to="/upload" className="secondary-btn"><FileUp size={16} /> Upload another</Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_.65fr]">
        <Panel title="Candidate profile" icon={UserRound}>
          <h2 className="text-xl font-bold text-navy-950">{contact.name || 'Candidate'}</h2>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
            {contact.email && <span className="inline-flex items-center gap-2"><Mail size={15} />{contact.email}</span>}
            {contact.phone && <span className="inline-flex items-center gap-2"><Phone size={15} />{contact.phone}</span>}
            {contact.linkedin && <a className="inline-flex items-center gap-2 hover:text-navy-800" href={contact.linkedin.startsWith('http') ? contact.linkedin : `https://${contact.linkedin}`} target="_blank" rel="noreferrer"><Linkedin size={15} />LinkedIn</a>}
            {contact.github && <a className="inline-flex items-center gap-2 hover:text-navy-800" href={contact.github.startsWith('http') ? contact.github : `https://${contact.github}`} target="_blank" rel="noreferrer"><Github size={15} />GitHub</a>}
            {!contact.email && !contact.phone && !contact.linkedin && !contact.github && <span>Contact information was not identified.</span>}
          </div>
          {data.summary && <div className="mt-5 border-t border-slate-100 pt-4"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Profile summary</p><p className="text-sm leading-6 text-slate-600">{data.summary}</p></div>}
        </Panel>

        <Panel title="ATS completeness score" icon={Award}>
          <div className="flex items-center gap-5">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(#E43D12 ${score * 3.6}deg,#EBE9E1 0deg)` }}>
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white"><span className="text-2xl font-bold text-navy-950">{score}%</span></div>
            </div>
            <div><p className="font-semibold text-navy-950">{ats.label || 'Resume score'}</p><p className="mt-1 text-xs leading-5 text-slate-500">A heuristic completeness indicator based on detected resume sections, not a hiring prediction.</p></div>
          </div>
        </Panel>
      </div>

      <div className="mt-5">
        <Panel title="Categorized skills" icon={Code2} count={`${data.skills?.length || 0} found`}>
          {skillGroups.length
            ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {skillGroups.map(group => <section key={group.title} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-xs font-semibold text-navy-900">{group.title}</h3><span className="text-[10px] font-medium text-slate-400">{group.items.length}</span></div>
                <div className="flex flex-wrap gap-1.5">{group.items.map(skill => <span key={skill} className="rounded-lg border border-blue-100 bg-white px-2.5 py-1.5 text-xs font-medium text-navy-800">{skill}</span>)}</div>
              </section>)}
            </div>
            : <p className="rounded-xl bg-slate-50 px-3 py-3 text-sm text-slate-400">No skills were identified in the uploaded resume.</p>}
        </Panel>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {entries.map(section => <Panel key={section.title} title={section.title} icon={section.icon} count={`${section.items?.length || 0} entries`}><Items items={section.items} /></Panel>)}
      </div>
    </div>
  )
}
