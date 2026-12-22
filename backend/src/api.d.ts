export type Database = Record<string, unknown[]>

export interface Store {
  readDb: () => Promise<Database>
  writeDb: (data: Database) => Promise<void>
}

export function connectStore(store: Store): void
export function ensureTechnicianData(db: Database): Database
export function handleRequest(request: {
  method: string
  url: string
  headers: { authorization?: string }
  body: unknown
}): Promise<{ status: number; payload: unknown }>
