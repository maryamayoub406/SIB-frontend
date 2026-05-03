import React, { useRef, useState, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Sphere, Line, Html, Stars } from '@react-three/drei'
import { motion, AnimatePresence } from 'framer-motion'
import { SectionHeader } from '../components/UI.jsx'
import * as THREE from 'three'

// Element color + radius database (CPK coloring)
const ELEMENT_PROPS = {
  Na: { color: '#ab5cf2', radius: 0.55, label: 'Sodium' },
  Fe: { color: '#e06633', radius: 0.45, label: 'Iron' },
  Mn: { color: '#9c7ac7', radius: 0.46, label: 'Manganese' },
  Co: { color: '#f090a0', radius: 0.44, label: 'Cobalt' },
  Ni: { color: '#50d050', radius: 0.44, label: 'Nickel' },
  V: { color: '#a6a6ab', radius: 0.41, label: 'Vanadium' },
  O: { color: '#ff4c4c', radius: 0.30, label: 'Oxygen' },
  P: { color: '#ff8000', radius: 0.36, label: 'Phosphorus' },
  Ti: { color: '#bfc2c7', radius: 0.48, label: 'Titanium' },
  Al: { color: '#bfa6a6', radius: 0.40, label: 'Aluminium' },
  Cr: { color: '#8a99c7', radius: 0.43, label: 'Chromium' },
  F: { color: '#90e050', radius: 0.25, label: 'Fluorine' },
  Li: { color: '#cc80ff', radius: 0.50, label: 'Lithium' },
  Zr: { color: '#c7c761', radius: 0.49, label: 'Zirconium' },
}

const CRYSTAL_STRUCTURES = {
  NaFeO2: {
    name: 'NaFeO2 — Layered Oxide',
    atoms: [
      { elem: 'Na', pos: [0, 0, 0] }, { elem: 'Na', pos: [2, 0, 0] },
      { elem: 'Na', pos: [0, 2, 0] }, { elem: 'Na', pos: [2, 2, 0] },
      { elem: 'Fe', pos: [1, 1, 1.5] }, { elem: 'Fe', pos: [1, 3, 1.5] },
      { elem: 'Fe', pos: [3, 1, 1.5] }, { elem: 'Fe', pos: [3, 3, 1.5] },
      { elem: 'O', pos: [0.5, 0.5, 0.8] }, { elem: 'O', pos: [1.5, 0.5, 0.8] },
      { elem: 'O', pos: [0.5, 1.5, 0.8] }, { elem: 'O', pos: [1.5, 1.5, 0.8] },
      { elem: 'O', pos: [0.5, 0.5, 2.2] }, { elem: 'O', pos: [1.5, 0.5, 2.2] },
      { elem: 'O', pos: [0.5, 1.5, 2.2] }, { elem: 'O', pos: [1.5, 1.5, 2.2] },
    ],
    bonds: [[0, 4], [1, 4], [2, 4], [1, 5], [2, 5], [3, 5], [0, 8], [1, 9], [4, 8], [4, 10]],
    lattice: { a: 2.9, b: 2.9, c: 3.1, alpha: 90, beta: 90, gamma: 120 },
    spaceGroup: 'R-3m',
  },
  Na3V2PO43: {
    name: 'Na₃V₂(PO₄)₃ — NASICON',
    atoms: [
      { elem: 'Na', pos: [0, 0, 0] }, { elem: 'Na', pos: [2, 0, 0] }, { elem: 'Na', pos: [1, 1.7, 0] },
      { elem: 'V', pos: [1, 0.57, 1.5] }, { elem: 'V', pos: [1, -0.57, -1.5] },
      { elem: 'P', pos: [0, 1.7, 1.0] }, { elem: 'P', pos: [2, 1.7, -1.0] },
      { elem: 'O', pos: [0.5, 1.1, 1.3] }, { elem: 'O', pos: [0, 2.4, 1.3] },
      { elem: 'O', pos: [1.5, 1.4, 0.8] }, { elem: 'O', pos: [0.7, 2.0, 0.5] },
    ],
    bonds: [[3, 7], [3, 9], [4, 8], [4, 10], [5, 7], [5, 8], [6, 10]],
    lattice: { a: 8.7, b: 8.7, c: 21.8, alpha: 90, beta: 90, gamma: 120 },
    spaceGroup: 'R-3c',
  },
  NaCoO2: {
    name: 'NaCoO2 — Layered',
    atoms: [
      { elem: 'Na', pos: [0, 0, 0] }, { elem: 'Na', pos: [2, 0, 0] },
      { elem: 'Co', pos: [1, 0.58, 1.6] }, { elem: 'O', pos: [0.4, 0.2, 0.9] },
      { elem: 'O', pos: [1.6, 0.2, 0.9] },
    ],
    bonds: [[2, 3], [2, 4], [0, 3], [1, 4]],
    lattice: { a: 2.8, b: 2.8, c: 10.7, alpha: 90, beta: 90, gamma: 120 },
    spaceGroup: 'R-3m',
  },
}

function parseFormula(formula) {
  const regex = /([A-Z][a-z]*)(\d*\.?\d*)/g;
  let match;
  const elements = {};
  while ((match = regex.exec(formula)) !== null) {
    const elem = match[1];
    const count = match[2] ? parseFloat(match[2]) : 1;
    elements[elem] = (elements[elem] || 0) + count;
  }
  return elements;
}

function generateCustomStructure(formula) {
  const elements = parseFormula(formula);
  const atoms = [];
  const totalAtoms = Object.values(elements).reduce((a, b) => a + b, 0);
  if (totalAtoms === 0) return null;
  const latticeSize = Math.max(3, Math.pow(totalAtoms, 1 / 3) * 2.5);
  Object.entries(elements).forEach(([elem, count]) => {
    const roundedCount = Math.ceil(count * 2);
    for (let i = 0; i < roundedCount; i++) {
      atoms.push({
        elem,
        pos: [(Math.random() - 0.5) * latticeSize, (Math.random() - 0.5) * latticeSize, (Math.random() - 0.5) * latticeSize]
      });
    }
  });
  const bonds = [];
  for (let i = 0; i < atoms.length; i++) {
    for (let j = i + 1; j < atoms.length; j++) {
      const dist = Math.sqrt(Math.pow(atoms[i].pos[0] - atoms[j].pos[0], 2) + Math.pow(atoms[i].pos[1] - atoms[j].pos[1], 2) + Math.pow(atoms[i].pos[2] - atoms[j].pos[2], 2));
      if (dist > 0.5 && dist < 3.0) bonds.push([i, j]);
    }
  }
  return { name: `${formula} — Atomic Model`, atoms, bonds };
}

function AtomSphere({ elem, position, onClick, hovered, setHovered }) {
  const ep = ELEMENT_PROPS[elem] ?? { color: '#888', radius: 0.35, label: elem }
  const ref = useRef()
  const isHov = hovered === `${elem}-${position.join(',')}`
  useFrame(() => { if (ref.current) ref.current.scale.setScalar(isHov ? 1.2 : 1.0) })
  return (
    <group position={position}>
      <Sphere ref={ref} args={[ep.radius * 0.7, 32, 32]}
        onClick={() => onClick({ elem, position, ...ep })}
        onPointerOver={() => setHovered(`${elem}-${position.join(',')}`)}
        onPointerOut={() => setHovered(null)}
      >
        <meshStandardMaterial color={ep.color} roughness={0.2} metalness={0.5} emissive={isHov ? ep.color : '#000'} emissiveIntensity={isHov ? 0.3 : 0} />
      </Sphere>
    </group>
  )
}

function BondLine({ start, end }) {
  return <Line points={[start, end]} color="rgba(0,212,164,0.3)" lineWidth={1.2} />
}

function RotatingGroup({ children, autoRotate }) {
  const ref = useRef()
  useFrame((_, delta) => { if (autoRotate && ref.current) ref.current.rotation.y += delta * 0.2 })
  return <group ref={ref}>{children}</group>
}

function CrystalScene({ structure, autoRotate, onAtomClick, hovered, setHovered }) {
  return (
    <>
      <Stars radius={100} depth={50} count={2000} factor={4} fade speed={1} />
      <ambientLight intensity={0.6} />
      <pointLight position={[10, 10, 10]} intensity={2} color="#ffffff" />
      <pointLight position={[-10, -10, 10]} intensity={1} color="#00d4a4" />
      <RotatingGroup autoRotate={autoRotate}>
        {structure.atoms.map((a, i) => (
          <AtomSphere key={i} elem={a.elem} position={a.pos} onClick={onAtomClick} hovered={hovered} setHovered={setHovered} />
        ))}
        {structure.bonds?.map(([i, j], k) => (
          <BondLine key={k} start={structure.atoms[i].pos} end={structure.atoms[j].pos} />
        ))}
      </RotatingGroup>
      <OrbitControls enableDamping dampingFactor={0.05} />
    </>
  )
}

export default function CrystalView() {
  const [selected, setSelected] = useState('NaFeO2')
  const [autoRotate, setAutoRotate] = useState(true)
  const [clickedAtom, setClickedAtom] = useState(null)
  const [hovered, setHovered] = useState(null)
  const [formulaInput, setFormulaInput] = useState('')
  const [customStructure, setCustomStructure] = useState(null)

  const structure = (selected === 'CUSTOM' && customStructure) ? customStructure : CRYSTAL_STRUCTURES[selected]
  const elementCounts = useMemo(() => {
    const counts = {}
    structure?.atoms?.forEach(a => { counts[a.elem] = (counts[a.elem] || 0) + 1 })
    return counts
  }, [structure])

  const handleDraw = () => {
    if (!formulaInput.trim()) return
    const s = generateCustomStructure(formulaInput.trim())
    if (s) { setCustomStructure(s); setSelected('CUSTOM'); setClickedAtom(null) }
  }

  return (
    <div className="animate-fade-in" style={{ paddingBottom: 40 }}>
      <SectionHeader title="⬡ 3D Crystal Structure Viewer" subtitle="Interactive atomic-scale visualization of sodium-ion battery cathode materials" />

      {/* Top Bar Controls */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 32, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>Materials:</span>
          {Object.keys(CRYSTAL_STRUCTURES).map(key => (
            <button key={key} onClick={() => { setSelected(key); setClickedAtom(null) }}
              style={{ padding: '6px 14px', borderRadius: 20, fontSize: 12, cursor: 'pointer', background: selected === key ? 'rgba(0,212,164,0.15)' : 'transparent', border: `1px solid ${selected === key ? 'var(--teal)' : 'var(--border)'}`, color: selected === key ? 'var(--teal)' : 'var(--text-secondary)', transition: 'all 0.2s', fontWeight: selected === key ? 600 : 400 }}>
              {key}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 300 }}>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>Custom Formula:</span>
          <input type="text" placeholder="e.g. Na2FePO4" className="input-field" style={{ flex: 1, padding: '10px 16px', fontSize: 14 }} value={formulaInput} onChange={e => setFormulaInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleDraw()} />
          <button onClick={handleDraw} className="btn-primary" style={{ padding: '10px 24px', background: 'var(--teal)', minWidth: 140 }}>Draw Structure</button>
        </div>
      </div>

      {/* Full Width 3D Canvas */}
      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', height: 620, position: 'relative', marginBottom: 20 }}>
        <Canvas camera={{ position: [0, 0, 10], fov: 45 }} gl={{ antialias: true }} style={{ background: 'radial-gradient(circle, #0d1f3c 0%, #060d1f 100%)' }}>
          <CrystalScene structure={structure} autoRotate={autoRotate} onAtomClick={setClickedAtom} hovered={hovered} setHovered={setHovered} />
        </Canvas>
        <div style={{ position: 'absolute', top: 20, left: 24, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border)', color: '#fff', fontSize: 14, fontWeight: 600 }}>{structure.name}</div>
        <AnimatePresence>
          {clickedAtom && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} style={{ position: 'absolute', bottom: 24, right: 24, background: 'rgba(10,22,40,0.95)', border: `1px solid ${clickedAtom.color}88`, borderRadius: 12, padding: 20, color: '#fff', width: 220, zIndex: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}><div style={{ width: 16, height: 16, borderRadius: '50%', background: clickedAtom.color, boxShadow: `0 0 10px ${clickedAtom.color}` }} /><span style={{ fontSize: 18, fontWeight: 800, color: clickedAtom.color }}>{clickedAtom.elem}</span></div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}><div><b>Element:</b> {clickedAtom.label}</div><div><b>Radius:</b> {(clickedAtom.radius * 100).toFixed(0)} pm</div><div><b>Position:</b> {clickedAtom.position.map(v => v.toFixed(2)).join(', ')}</div></div>
              <button onClick={() => setClickedAtom(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', marginTop: 12, fontSize: 11 }}>✕ Close</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Stats Grid */}
      <div className="page-grid-3">
        {[
          { label: 'Total Atoms', value: structure.atoms.length, color: 'var(--teal)' },
          { label: 'Bond Count', value: structure.bonds?.length ?? 0, color: 'var(--blue)' },
          { label: 'Unique Elements', value: Object.keys(elementCounts).length, color: 'var(--orange)' },
        ].map((stat, i) => (
          <div key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 24, textAlign: 'center' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.05em' }}>{stat.label}</div>
            <div style={{ fontSize: 32, fontWeight: 900, color: stat.color, fontFamily: 'Inter, sans-serif' }}>{stat.value}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
