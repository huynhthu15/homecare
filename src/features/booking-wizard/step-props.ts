import type { Service } from '@/lib/types'
import type { Catalogue, Draft, DraftErrors } from './draft'

export interface StepProps {
  draft: Draft
  catalogue: Catalogue
  service: Service | undefined
  errors: DraftErrors
  update: (changes: Partial<Draft>) => void
}
