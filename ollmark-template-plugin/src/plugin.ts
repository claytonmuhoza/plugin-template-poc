import type { File, Page, Shape, Text } from '@penpot/plugin-types'
import { JSONPath } from 'jsonpath-plus'

declare const penpot: {
  ui: {
    open: (name: string, url: string, options?: { width: number; height: number }) => void
    onMessage: <T>(cb: (message: T) => void) => void
    sendMessage: (message: unknown) => void
  }
  closePlugin: () => void
  currentFile: File | null
  currentPage: Page | null
}

const TEMPLATE_PREFIX = 'template_'
const META_DESC_KEY = 'ollmark.description'
const META_DATE_KEY = 'ollmark.date'

// ✅ DEV: ng serve
const UI_URL = 'http://localhost:4200/' // <- important (évite /ui => NG04002)
// ✅ PROD: remplacez par 'ui/index.html'

type TemplateMeta = {
  id: string
  pageId: string
  name: string
  description?: string
  date?: string
}

type GeneratePayload = {
  templateId: string
  templatePageId: string
  outputName: string
  variables: Record<string, any>
}

type UIMessage =
  | { type: 'LIST_TEMPLATES' }
  | { type: 'SAVE_META'; templateId: string; templatePageId: string; description: string; date: string }
  | { type: 'GENERATE'; payload: GeneratePayload }
  | { type: 'CLOSE' }

// -------------------- utils --------------------
function isTemplateRoot(shape: Shape): boolean {
  return typeof shape.name === 'string' && shape.name.startsWith(TEMPLATE_PREFIX)
}

function getMeta(shape: Shape): { description?: string; date?: string } {
  const description = shape.getPluginData(META_DESC_KEY) || undefined
  const date = shape.getPluginData(META_DATE_KEY) || undefined
  return { description, date }
}

function setMeta(shape: Shape, meta: { description?: string; date?: string }) {
  if (meta.description !== undefined) shape.setPluginData(META_DESC_KEY, meta.description)
  if (meta.date !== undefined) shape.setPluginData(META_DATE_KEY, meta.date)
}

function extractExpressionsFromName(name: string): string[] {
  const out: string[] = []
  const re = /\$\{([^}]+)\}/g
  let m: RegExpExecArray | null
  while ((m = re.exec(name)) !== null) out.push(m[1].trim())
  return out
}

function hasChildren(shape: Shape): shape is Shape & { children: Shape[] } {
  return Array.isArray((shape as any).children)
}

function traverse(shape: Shape, fn: (s: Shape) => void) {
  fn(shape)
  if (!hasChildren(shape)) return
  for (const c of shape.children) traverse(c, fn)
}

function isText(shape: Shape): shape is Text {
  return (shape as any).type === 'text' && typeof (shape as any).characters === 'string'
}

function evalExpressionsLocal(expressions: string[], context: any): Record<string, any> {
  const results: Record<string, any> = {}

  for (const expr of expressions) {
    try {
      const value = JSONPath({ path: expr, json: context, wrap: true })
      results[expr] = Array.isArray(value) ? (value.length === 1 ? value[0] : value) : value
    } catch {
      results[expr] = null
    }
  }

  return results
}

function toRenderedString(value: any): string {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.map(toRenderedString).join(', ')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

// Penpot refuse parfois '' => on force au moins un espace
function safeCharacters(s: string): string {
  return s.trim().length === 0 ? ' ' : s
}

// -------------------- core --------------------
async function listTemplates(): Promise<TemplateMeta[]> {
  const file = penpot.currentFile
  if (!file) return []

  const templates: TemplateMeta[] = []
  for (const page of file.pages) {
    const shapes = page.findShapes()
    for (const s of shapes) {
      if (!isTemplateRoot(s)) continue
      const meta = getMeta(s)
      templates.push({
        id: s.id,
        pageId: page.id,
        name: s.name,
        description: meta.description,
        date: meta.date
      })
    }
  }
  templates.sort((a, b) => a.name.localeCompare(b.name))
  return templates
}

function getShapeById(pageId: string, shapeId: string): Shape | null {
  const file = penpot.currentFile
  if (!file) return null
  const page = file.pages.find((p) => p.id === pageId)
  if (!page) return null
  return page.getShapeById(shapeId)
}


const GAP = 80
function placeCloneOnCurrentPage(clone: Shape) {
  // POC : zone visible standard
  clone.x = GAP
  clone.y = GAP
}
function placeCloneNearTemplate(root: Shape, clone: Shape) {
  const w = typeof (root as any).width === 'number' ? (root as any).width : 0
  const h = typeof (root as any).height === 'number' ? (root as any).height : 0

  clone.x = root.x + (w > 0 ? w + GAP : GAP)
  clone.y = root.y
}
function appendOnCurrentPageTop(clone: Shape) {
  const page: any = penpot.currentPage
  if (!page) throw new Error('Aucune page courante')

  // Plusieurs versions de l’API existent : on essaie les variantes les plus probables
  // 1) page.appendChild
  if (page.appendChild) {
    page.appendChild(clone)
    return
  }

  // 2) page.root.appendChild
  const pageRoot: any = (page as any).root
  if (pageRoot?.appendChild) {
    pageRoot.appendChild(clone)
    return
  }

  // 3) page.addShape / addChild (selon version)
  if (page.addShape) {
    page.addShape(clone)
    return
  }

  throw new Error("Impossible d'insérer le clone sur la page courante (API append introuvable).")
}




async function generateFromTemplate(root: Shape, payload: GeneratePayload): Promise<Shape> {
  const clone = root.clone()
  clone.name = payload.outputName
  placeCloneNearTemplate(root, clone)
  const exprSet = new Set<string>()
  traverse(clone, (s) => {
    for (const e of extractExpressionsFromName(s.name ?? '')) exprSet.add(e)
  })

  const expressions = [...exprSet]
  const results = evalExpressionsLocal(expressions, payload.variables)

  const warnings: Array<{ shapeId: string; expr: string }> = []

  traverse(clone, (s) => {
    const exprs = extractExpressionsFromName(s.name ?? '')
    if (exprs.length === 0) return

    const rendered = exprs
      .map((e) => {
        const v = results[e]
        if (v === null || v === undefined) warnings.push({ shapeId: s.id, expr: e })
        return toRenderedString(v)
      })
      .join(' ')

    if (isText(s)) {
      s.characters = safeCharacters(rendered) // ✅ évite “Value not valid: . Code: :characters”
    } else {
      s.name = (s.name ?? '').replace(/\$\{[^}]+\}/g, rendered)
    }
  })

  appendOnCurrentPageTop(clone)

  placeCloneOnCurrentPage(clone)

  if (warnings.length) penpot.ui.sendMessage({ type: 'WARN', warnings: warnings.slice(0, 50) })
  return clone
}

// -------------------- UI wiring --------------------
penpot.ui.open('OllMark Templating (POC)', UI_URL, { width: 440, height: 680 })

penpot.ui.onMessage<UIMessage>(async (msg) => {
  try {
    if (msg.type === 'LIST_TEMPLATES') {
      penpot.ui.sendMessage({ type: 'TEMPLATES', templates: await listTemplates() })
      return
    }

    if (msg.type === 'SAVE_META') {
      const shape = getShapeById(msg.templatePageId, msg.templateId)
      if (!shape) throw new Error('Template root introuvable')
      setMeta(shape, { description: msg.description, date: msg.date })
      penpot.ui.sendMessage({ type: 'META_SAVED', templateId: msg.templateId })
      return
    }

    if (msg.type === 'GENERATE') {
      const root = getShapeById(msg.payload.templatePageId, msg.payload.templateId)
      if (!root) throw new Error('Template root introuvable')
      const created = await generateFromTemplate(root, msg.payload)
      penpot.ui.sendMessage({ type: 'GENERATED', id: created.id })
      return
    }

    if (msg.type === 'CLOSE') penpot.closePlugin()
  } catch (e: any) {
    penpot.ui.sendMessage({ type: 'ERROR', message: e?.message ?? String(e) })
  }
})
