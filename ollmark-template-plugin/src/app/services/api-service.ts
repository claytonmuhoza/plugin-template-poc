import { Injectable } from '@angular/core'

export type OllcaType = 'marketplace' | 'boutique' | 'produit'

@Injectable({ providedIn: 'root' })
export class ApiService {
  baseUrl = 'http://localhost:8080'

  async searchOllca(type: OllcaType, query: string): Promise<Array<{ id: string; label: string; payload: any }>> {
    const url = `${this.baseUrl}/ollca/${type}/search?query=${encodeURIComponent(query)}`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Search error: ${res.status}`)
    return res.json()
  }
}
