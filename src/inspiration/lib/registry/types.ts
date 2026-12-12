export type { Bilingual } from '../themes/types'

import type { ComponentType } from 'react'
import type { Bilingual } from '../themes/types'

export type Section = 'motion' | 'components' | 'recipes'

export type Engine = 'css' | 'motion' | 'gsap' | 'svg' | 'canvas' | 'radix' | 'echarts' | 'recharts'

export interface EntryDraft {
  id: string
  name: Bilingual
  description: Bilingual
  category: string
  tags: string[]
  engines: Engine[]
  deps: string[]
  demo: ComponentType
}

export interface CategoryDef {
  id: string
  section: Section
  label: Bilingual
}

export const SECTIONS: { id: Section; label: Bilingual }[] = [
  { id: 'motion', label: { zh: '动效', en: 'Motion' } },
  { id: 'components', label: { zh: 'UI 组件', en: 'UI Components' } },
  { id: 'recipes', label: { zh: '组件整合', en: 'Recipes' } },
]

export const CATEGORIES: CategoryDef[] = [
  { id: 'entrance', section: 'motion', label: { zh: '入场动画', en: 'Entrance' } },
  { id: 'exit', section: 'motion', label: { zh: '退场动画', en: 'Exit' } },
  { id: 'transition', section: 'motion', label: { zh: '页面转场', en: 'Page transitions' } },
  { id: 'reveal', section: 'motion', label: { zh: '滚动揭示', en: 'Scroll reveal' } },
  { id: 'parallax', section: 'motion', label: { zh: '视差与滚动', en: 'Parallax & scroll' } },
  { id: 'pin', section: 'motion', label: { zh: '钉住与横向滚动', en: 'Pinning & horizontal' } },
  { id: 'gesture', section: 'motion', label: { zh: '手势交互', en: 'Gestures' } },
  { id: 'micro', section: 'motion', label: { zh: '微交互', en: 'Micro-interactions' } },
  { id: 'text', section: 'motion', label: { zh: '文字动效', en: 'Text motion' } },
  { id: 'loader', section: 'motion', label: { zh: '加载器', en: 'Loaders' } },
  { id: 'background', section: 'motion', label: { zh: '动态背景', en: 'Animated backgrounds' } },
  { id: 'shader', section: 'motion', label: { zh: '着色器与纹理', en: 'Shaders & textures' } },
  { id: 'svg', section: 'motion', label: { zh: 'SVG 与 3D', en: 'SVG & 3D' } },
  { id: 'data', section: 'motion', label: { zh: '数据与图表动效', en: 'Data & charts' } },

  { id: 'form', section: 'components', label: { zh: '表单与录入', en: 'Forms & input' } },
  { id: 'display', section: 'components', label: { zh: '数据展示', en: 'Data display' } },
  { id: 'navigation', section: 'components', label: { zh: '导航与布局', en: 'Navigation & layout' } },
  { id: 'overlay', section: 'components', label: { zh: '浮层与反馈', en: 'Overlays & feedback' } },
  { id: 'editor', section: 'components', label: { zh: '编辑器与图表', en: 'Editors & charts' } },

  { id: 'page-section', section: 'recipes', label: { zh: '页面区块', en: 'Page sections' } },
  { id: 'app-shell', section: 'recipes', label: { zh: '应用外壳', en: 'App shells' } },
  { id: 'pattern', section: 'recipes', label: { zh: '通用模式', en: 'Common patterns' } },
  { id: 'marketing', section: 'recipes', label: { zh: '营销区块', en: 'Marketing blocks' } },
  { id: 'data-view', section: 'recipes', label: { zh: '数据视图', en: 'Data views' } },
  { id: 'auth', section: 'recipes', label: { zh: '认证与账户', en: 'Auth & account' } },
  { id: 'feedback-view', section: 'recipes', label: { zh: '状态与反馈', en: 'States & feedback' } },
  { id: 'commerce', section: 'recipes', label: { zh: '电商与交易', en: 'Commerce' } },
  { id: 'content', section: 'recipes', label: { zh: '内容与媒体', en: 'Content & media' } },
  { id: 'workspace', section: 'recipes', label: { zh: '工作区与协作', en: 'Workspace & collaboration' } },
]

export const CATEGORY_BY_ID = new Map(CATEGORIES.map((category) => [category.id, category]))

export const ENGINE_LABELS: Record<Engine, Bilingual> = {
  css: { zh: 'CSS', en: 'CSS' },
  motion: { zh: 'Motion', en: 'Motion' },
  gsap: { zh: 'GSAP', en: 'GSAP' },
  svg: { zh: 'SVG', en: 'SVG' },
  canvas: { zh: 'Canvas', en: 'Canvas' },
  radix: { zh: 'Radix', en: 'Radix' },
  echarts: { zh: 'ECharts', en: 'ECharts' },
  recharts: { zh: 'Recharts', en: 'Recharts' },
}