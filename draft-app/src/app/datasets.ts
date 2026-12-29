import type { Dataset, DatasetIndexEntry, LogoFile } from '../data/types.ts'

const BASE = import.meta.env.BASE_URL

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (res.status !== 200) throw new Error(`Daten konnten nicht geladen werden (${url}: HTTP ${res.status})`)
  return (await res.json()) as T
}

export function loadIndex(): Promise<DatasetIndexEntry[]> {
  return getJson<DatasetIndexEntry[]>(`${BASE}data/index.json`)
}

export function loadDataset(file: string): Promise<Dataset> {
  return getJson<Dataset>(`${BASE}data/${file}`)
}

export function loadLogos(): Promise<LogoFile> {
  return getJson<LogoFile>(`${BASE}data/logos.json`)
}
