import { Component, computed, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import {ApiService, OllcaType} from '../../services/api-service';
import {PenpotBridgeService, TemplateMeta} from '../../services/penpot-bridge-service';
import {JsonPipe} from '@angular/common';

type OllcaItem = { id: string; label: string; payload: any }
@Component({
  selector: 'app-template-form',
  imports: [FormsModule, JsonPipe],
  templateUrl: './template-form.html',
  styleUrl: './template-form.css',
})
export class TemplateForm {
  templates = signal<TemplateMeta[]>([])
  status = signal('')
  error = signal('')

  selectedTemplateKey = signal<string | null>(null);
  selectedTemplate = computed(() => {
    const key = this.selectedTemplateKey(); // Lecture du signal !
    if (!key) return null;

    const [pageId, id] = key.split('::');
    return this.templates().find((t) => t.pageId === pageId && t.id === id) ?? null;
  });
  onTemplateChange(key: string | null) {
    this.selectedTemplateKey.set(key);
    this.syncMetaInputs();
  }

  metaDescription = ''
  metaDate = ''
  outputName = 'Contenu généré'

  ollcaTypes: OllcaType[] = ['marketplace', 'boutique', 'produit']
  ollcaQueries: Record<OllcaType, string> = { marketplace: '', boutique: '', produit: '' }
  ollcaResults: Record<OllcaType, OllcaItem[]> = { marketplace: [], boutique: [], produit: [] }
  selectedOllca: Record<OllcaType, OllcaItem | null> = { marketplace: null, boutique: null, produit: null }

  freeVarName = 'ctx'
  freeVarJson = '{ "title": "Hello", "priceText": "9.99€" }'
  jsonValid = signal(true)
  jsonError = signal('')
  freeVars = signal<Record<string, any>>({})
  hasFreeVars = computed(() => Object.keys(this.freeVars()).length > 0)

  constructor(private bridge: PenpotBridgeService, private api: ApiService) {
    this.bridge.onMessage((msg) => {
      if (msg?.type === 'TEMPLATES') {
        this.templates.set(msg.templates ?? [])
        this.syncMetaInputs()
        this.status.set('Templates chargés')
      }
      if (msg?.type === 'META_SAVED') this.status.set('Métadonnées sauvegardées')
      if (msg?.type === 'GENERATED') this.status.set(`Généré: ${msg.id}`)
      if (msg?.type === 'ERROR') this.error.set(msg.message ?? 'Erreur')
    })

    this.validateJson()
    this.refresh()
  }

  templateKey(t: TemplateMeta) {
    return `${t.pageId}::${t.id}`
  }

  refresh() {
    this.error.set('')
    this.status.set('Chargement templates...')
    this.bridge.listTemplates()
  }

  syncMetaInputs() {
    const t = this.selectedTemplate()
    this.metaDescription = t?.description ?? ''
    this.metaDate = t?.date ?? ''
  }

  saveMeta() {
    const t = this.selectedTemplate()
    if (!t) return
    this.status.set('Sauvegarde meta...')
    this.bridge.saveMeta(t.id, t.pageId, this.metaDescription, this.metaDate)
  }

  async search(type: OllcaType) {
    const q = this.ollcaQueries[type] ?? ''
    if (q.length < 2) {
      this.ollcaResults[type] = []
      return
    }
    try {
      this.ollcaResults[type] = await this.api.searchOllca(type, q)
    } catch (e: any) {
      this.error.set(e?.message ?? String(e))
    }
  }

  selectOllca(type: OllcaType, item: OllcaItem) {
    this.selectedOllca[type] = item
    this.ollcaResults[type] = []
    this.ollcaQueries[type] = item.label
  }

  validateJson() {
    try {
      JSON.parse(this.freeVarJson)
      this.jsonValid.set(true)
      this.jsonError.set('')
    } catch (e: any) {
      this.jsonValid.set(false)
      this.jsonError.set(e?.message ?? 'JSON invalide')
    }
  }

  addFreeVar() {
    const value = JSON.parse(this.freeVarJson)
    this.freeVars.set({ ...this.freeVars(), [this.freeVarName]: value })
    this.status.set(`Variable libre ajoutée: ${this.freeVarName}`)
  }

  generate() {
    const t = this.selectedTemplate()
    if (!t) return

    // contexte JSONPath: $.produit.name, $.boutique.city, $.ctx.title...
    const variables: Record<string, any> = {}

    for (const k of this.ollcaTypes) {
      if (this.selectedOllca[k]) variables[k] = this.selectedOllca[k]!.payload
    }
    Object.assign(variables, this.freeVars())

    this.status.set('Génération en cours...')
    this.error.set('')

    this.bridge.generate({
      templateId: t.id,
      templatePageId: t.pageId,
      outputName: this.outputName,
      variables
    })
  }

  close() {
    this.bridge.close()
  }
}
