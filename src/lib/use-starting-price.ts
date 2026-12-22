import { startingPrice } from './pricing'
import { useBookingOptions, useRepairOptions } from './queries'
import type { Service } from './types'

/** The least a service can cost, or undefined until the fees are known. */
export function useStartingPrice() {
  const options = useBookingOptions().data
  const repair = useRepairOptions().data
  return (service: Service) => (options && repair ? startingPrice(service, options, repair) : undefined)
}
