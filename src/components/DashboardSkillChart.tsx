import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Skill } from '../domain'

export default function DashboardSkillChart({ skills }: { skills: Skill[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={skills} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="skill-level" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#5b67df" stopOpacity={0.28}/>
            <stop offset="95%" stopColor="#5b67df" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5"/>
        <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill:'#8c96a8', fontSize:10 }}/>
        <YAxis domain={[0,100]} tickLine={false} axisLine={false} tick={{ fill:'#8c96a8', fontSize:12 }}/>
        <Tooltip/>
        <Area type="monotone" dataKey="level" name="Current" stroke="#5b67df" strokeWidth={2.5} fill="url(#skill-level)"/>
        <Line type="monotone" dataKey="target" name="Target" stroke="#9aa3b2" strokeDasharray="4 4"/>
      </AreaChart>
    </ResponsiveContainer>
  )
}
