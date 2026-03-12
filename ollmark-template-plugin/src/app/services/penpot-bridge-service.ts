import { Injectable } from '@angular/core';
export type TemplateMeta = { id: string; pageId: string; name: string; description?: string; date?: string }

@Injectable({
  providedIn: 'root',
})
export class PenpotBridgeService {
  private listeners: Array<(msg: any) => void> = []

  constructor() {
    window.addEventListener('message', (event) => {
      this.listeners.forEach((l) => l(event.data))
    })
  }

  onMessage(cb: (msg: any) => void) {
    this.listeners.push(cb)
  }

  send(msg: any) {
    parent.postMessage(msg, '*')
  }

  listTemplates() {
    this.send({ type: 'LIST_TEMPLATES' })
  }

  saveMeta(templateId: string, templatePageId: string, description: string, date: string) {
    this.send({ type: 'SAVE_META', templateId, templatePageId, description, date })
  }

  generate(payload: any) {
    this.send({ type: 'GENERATE', payload })
  }

  close() {
    this.send({ type: 'CLOSE' })
  }
}
