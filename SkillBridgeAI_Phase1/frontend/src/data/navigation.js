import {
  LayoutDashboard, Upload, BriefcaseBusiness, FileSearch,
  ChartNoAxesCombined, Compass, Map, FilePenLine, House
} from 'lucide-react'

export const navigation = [
  { label: 'Home', path: '/', icon: House },
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'Resume Upload', path: '/upload', icon: Upload },
  { label: 'Career Explorer', path: '/careers', icon: BriefcaseBusiness },
  { label: 'Resume Analysis', path: '/analysis', icon: FileSearch },
  { label: 'Skill Gap', path: '/skill-gap', icon: ChartNoAxesCombined },
  { label: 'Recommendations', path: '/recommendations', icon: Compass },
  { label: 'Learning Roadmap', path: '/roadmap', icon: Map },
  { label: 'Resume Improvement', path: '/resume-improvement', icon: FilePenLine }
]
