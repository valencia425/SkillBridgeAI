import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UploadCloud, FileText, X, LoaderCircle, ShieldCheck } from 'lucide-react'
import api from '../lib/api'
import { trackActivity } from '../lib/activity'

export default function ResumeUpload() {
  const [file,setFile] = useState(null), [error,setError] = useState(''), [busy,setBusy] = useState(false)
  const inputRef = useRef(null), navigate = useNavigate()
  function chooseFile(selected) {
    setError('')
    if (!selected) return
    const ext = selected.name.split('.').pop().toLowerCase()
    if (!['pdf','docx'].includes(ext)) return setError('Please choose a PDF or DOCX file.')
    if (selected.size > 10*1024*1024) return setError('File size must be 10 MB or less.')
    setFile(selected)
  }
  async function analyze() {
    if (!file) return setError('Select a resume first.')
    setBusy(true); setError('')
    const form = new FormData(); form.append('resume',file)
    try {
      const {data} = await api.post('/analyze-resume',form,{headers:{'Content-Type':'multipart/form-data'}})
      const uploadedAt = new Date().toISOString()
      localStorage.setItem('skillbridge_resume_analysis',JSON.stringify({
        fileName:data.file_name, extractedText:data.extracted_text, structuredData:data.structured_data,
        atsScore:data.ats_score, uploadedAt
      }))
      trackActivity({ id:`resume-uploaded-${uploadedAt}`, title:'Resume uploaded', description:file.name, href:'/analysis', timestamp:uploadedAt })
      trackActivity({ id:`resume-analyzed-${uploadedAt}`, title:'Resume analyzed', description:'Your resume profile and ATS score are ready.', href:'/analysis', timestamp:uploadedAt })
      navigate('/analysis')
    } catch(err) { setError(err.response?.data?.error || 'Analysis failed. Make sure the backend is running.') }
    finally { setBusy(false) }
  }
  return <div className="page-enter mx-auto max-w-4xl">
    <p className="eyebrow">RESUME INTELLIGENCE</p><h1 className="page-title">Upload your resume</h1>
    <p className="page-subtitle mb-7">Upload a PDF or DOCX file to extract your profile, skills and experience.</p>
    <section className="card p-6 sm:p-9">
      <button type="button" onClick={()=>inputRef.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();chooseFile(e.dataTransfer.files?.[0])}} className="flex min-h-64 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/50 px-5 text-center hover:border-navy-800">
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-navy-800 shadow-sm"><UploadCloud size={28}/></span>
        <span className="text-lg font-semibold text-navy-950">Drop your resume here</span><span className="mt-2 text-sm text-slate-500">or browse files · PDF or DOCX · Maximum 10 MB</span>
        <span className="mt-5 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white">Choose file</span>
      </button>
      <input ref={inputRef} type="file" accept=".pdf,.docx" className="hidden" onChange={e=>chooseFile(e.target.files?.[0])}/>
      {file && <div className="mt-5 flex items-center gap-3 rounded-xl border border-slate-200 p-4"><FileText className="text-navy-800"/><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{file.name}</p><p className="text-xs text-slate-500">{(file.size/1048576).toFixed(2)} MB</p></div><button onClick={()=>setFile(null)} aria-label="Remove file"><X size={18}/></button></div>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4"><p className="flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={16}/> Uploaded files are deleted after processing.</p><button disabled={!file||busy} onClick={analyze} className="primary-btn disabled:opacity-50">{busy?<LoaderCircle className="animate-spin" size={16}/>:null}{busy?'Analyzing...':'Analyze resume'}</button></div>
    </section>
  </div>
}
