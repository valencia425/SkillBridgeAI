import { Sparkles } from 'lucide-react'
import PageHeader from './PageHeader'

export default function ComingSoon({ title, description }) {
  return (
    <div className="page-enter">
      <PageHeader title={title} description={description}/>
      <div className="flex min-h-[330px] flex-col items-center justify-center rounded-2xl border border-dashed border-indigo-200 bg-white px-6 text-center shadow-soft">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><Sparkles size={25}/></div>
        <h2 className="text-lg font-semibold text-navy-900">{title} workspace</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">The page route and layout are ready. Its working functionality will be implemented in the upcoming development phases.</p>
        <span className="mt-5 rounded-full bg-violet-50 px-3 py-1.5 text-[11px] font-semibold text-violet-700">Frontend foundation ready</span>
      </div>
    </div>
  )
}
