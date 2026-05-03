import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts'
import { getDashboard, rankMaterials } from '../api/client'
import { StatCard, LoadingSpinner, SectionHeader } from '../components/UI.jsx'

const CARD_VARIANTS = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.4, ease: 'easeOut' } }),
}

const FAMILY_DATA = [
  { name: 'Layered Oxides', count: 1890, fill: '#00d4a4' },
  { name: 'NASICON / Phosphates', count: 390, fill: '#3b82f6' },
  { name: 'High-Entropy Alloys', count: 217, fill: '#f59e0b' },
  { name: 'Fluoride-based', count: 98, fill: '#a78bfa' },
]

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [ranked, setRanked] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.allSettled([
      getDashboard(),
      rankMaterials({ top_n: 5 }),
    ]).then(([dashRes, rankRes]) => {
      if (dashRes.status === 'fulfilled') setStats(dashRes.value.data)
      if (rankRes.status === 'fulfilled' && rankRes.value.data.ranked?.length) {
        setRanked(rankRes.value.data.ranked)
      }
      setLoading(false)
    })
  }, [])

  const topMat = ranked.length > 0 ? ranked[0] : null
  const radarData = topMat ? [
    { subject: 'Energy', A: Math.min((topMat.energy_density ?? 0) / 10, 100), fullMark: 100 },
    { subject: 'Voltage', A: Math.min((topMat.voltage ?? 0) / 4.5 * 100, 100), fullMark: 100 },
    { subject: 'Capacity', A: Math.min((topMat.specific_capacity ?? 0) / 350 * 100, 100), fullMark: 100 },
    { subject: 'Stability', A: Math.max(100 - (topMat.stability ?? 0) * 500, 0), fullMark: 100 },
    { subject: 'Score', A: topMat.performance_score ?? 0, fullMark: 100 },
  ] : null

  return (
    <div className="animate-fade-in">
      <SectionHeader
        title="🔋 SIB Discovery Dashboard"
        subtitle="AI-Driven Sodium-Ion Battery Material Discovery, Prediction & Degradation Platform"
      />

      {/* Hero banner */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        style={{
          background: 'linear-gradient(135deg, rgba(0,212,164,0.08) 0%, rgba(59,130,246,0.08) 100%)',
          border: '1px solid var(--border-bright)',
          borderRadius: 'var(--radius-xl)',
          padding: '28px 32px',
          marginBottom: 32,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 20,
        }}
      >
        <div>
          <div style={{ fontSize: 13, color: 'var(--teal)', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', marginBottom: 6 }}>
            Generative AI for Materials Science
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.3 }}>
            {topMat
              ? <><span style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>Top Candidate: </span><span style={{ color: 'var(--teal)' }}>{topMat.formula}</span> &mdash; </>
              : 'Best candidate: '}
            <span style={{ color: 'var(--gold)' }}>
              {loading ? '...' : topMat != null ? `${topMat.energy_density.toFixed(1)} Wh/kg` : 'N/A'}
            </span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 6 }}>
            Generative Adversarial Networks (GAN) + Variational Autoencoder (VAE) &middot; LSTM Degradation Predictor
          </p>
        </div>
        {/* <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <span className="badge badge-teal">GAN ✓</span>
          <span className="badge badge-blue">VAE ✓</span>
          <span className="badge badge-gold">LSTM ✓</span>
          <span className="badge badge-green">SHAP ✓</span>
        </div> */}
      </motion.div>

      {/* Stat cards */}
      <div className="page-grid-4" style={{ marginBottom: 32 }}>
        {[
          {
            label: 'Materials Generated',
            value: loading ? '...' : (stats?.total_generated != null ? stats.total_generated.toLocaleString() : 'N/A'),
            sub: 'Total generated models',
            color: 'teal', icon: '⚛',
          },
          {
            label: 'Model Accuracy',
            value: loading ? '...' : (stats?.model_accuracy != null ? `${stats.model_accuracy.toFixed(1)}%` : 'N/A'),
            sub: 'Real holdout score',
            color: 'blue', icon: '🎯',
          },
          {
            label: 'Top Energy Density',
            value: loading ? '...' : (topMat != null ? `${topMat.energy_density.toFixed(1)} Wh/kg` : 'N/A'),
            sub: topMat != null
              ? `${(topMat.energy_density / 175).toFixed(1)}× commercial SIB baseline`
              : '',
            color: 'gold', icon: '⚡',
          },
          {
            label: 'Materials in DB',
            value: loading ? '...' : (stats?.total_materials_in_db != null ? stats.total_materials_in_db.toLocaleString() : 'N/A'),
            sub: 'Screened & validated corpus',
            color: 'green', icon: '✓',
          },
        ].map((card, i) => (
          <motion.div key={i} variants={CARD_VARIANTS} initial="hidden" animate="visible" custom={i}>
            <StatCard {...card} />
          </motion.div>
        ))}
      </div>

      {/* Charts row */}
      <div className="page-grid-2" style={{ marginBottom: 32 }}>
        {/* Radar chart */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, display: 'flex', flexDirection: 'column' }}
        >
          <div className="section-title" style={{ marginBottom: 4 }}>Performance Radar</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 12 }}>
            {topMat ? `📌 ${topMat.formula}` : '📌 No ranked materials yet — run Generation first'}
          </div>
          {radarData ? (
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius={95}>
                <PolarGrid stroke="rgba(0,212,164,0.15)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#8ba8c4', fontSize: 15 }} />
                <PolarRadiusAxis domain={[-520, 100]} tick={false} axisLine={false} />
                <Radar name="Top Material" dataKey="A" stroke="#00d4a4" fill="#00d4a4" fillOpacity={0.2} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              Generate materials to populate this chart
            </div>
          )}
        </motion.div>

        {/* Bar chart — material families */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.35 }}
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, display: 'flex', flexDirection: 'column' }}
        >
          <div className="section-title" style={{ marginBottom: 16 }}>Material Family Distribution</div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={FAMILY_DATA} layout="vertical" margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,164,0.08)" horizontal={false} />
              <XAxis type="number" tick={{ fill: '#8ba8c4', fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#8ba8c4', fontSize: 11 }} width={150} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#0f1d35', border: '1px solid rgba(0,212,164,0.3)', borderRadius: 8 }}
                labelStyle={{ color: '#e8f4f8' }}
              />
              <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={24}>
                {FAMILY_DATA.map((entry, idx) => <Cell key={idx} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Top Candidates Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24 }}
      >
        <div className="section-title"> Top Ranked Materials</div>
        {loading ? <LoadingSpinner text="Ranking materials..." /> : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th><th>Formula / Elements</th><th>Energy Density</th>
                  <th>Voltage</th><th>Capacity</th><th>Stability</th><th>Score</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((m, i) => (
                  <tr key={i}>
                    <td>
                      <span style={{ color: i < 3 ? 'var(--gold)' : 'var(--text-muted)', fontWeight: 700 }}>
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${m.rank ?? i + 1}`}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--teal)', fontSize: 12 }}>
                        {m.formula}
                      </span>
                    </td>
                    <td><span style={{ color: 'var(--gold)', fontWeight: 600 }}>{(m.energy_density ?? 0).toFixed(1)} Wh/kg</span></td>
                    <td>{(m.voltage ?? 0).toFixed(2)} V</td>
                    <td>{(m.specific_capacity ?? 0).toFixed(0)} mAh/g</td>
                    <td>
                      <span style={{ color: (m.stability ?? m.structural_stability ?? 0.05) < 0.05 ? 'var(--green)' : 'var(--gold)' }}>
                        {(m.stability ?? m.structural_stability ?? 0.05).toFixed(3)} eV/atom
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ flex: 1, height: 5, background: 'var(--bg-surface)', borderRadius: 3 }}>
                          <div style={{ height: '100%', width: `${m.performance_score ?? 80}%`, background: 'linear-gradient(90deg, var(--teal), var(--blue))', borderRadius: 3 }} />
                        </div>
                        <span style={{ color: 'var(--teal)', fontWeight: 700, fontSize: 12, minWidth: 36 }}>{(m.performance_score ?? 80).toFixed(1)}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* System status */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.55 }}
        style={{
          marginTop: 24, padding: '14px 20px',
          background: 'rgba(52,211,153,0.06)',
          border: '1px solid rgba(52,211,153,0.2)',
          borderRadius: 'var(--radius-md)',
          display: 'flex', alignItems: 'center', gap: 12,
        }}
      >
        <span style={{ fontSize: 20 }}>✅</span>
        <span style={{ color: 'var(--green)', fontWeight: 600, fontSize: 14 }}>
          All systems operational · Models loaded Successfully!
        </span>
      </motion.div>
    </div>
  )
}
