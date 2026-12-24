import { foldText } from '@/lib/format'
import type { Service } from '@/lib/types'

/** Things people name in a device or reminder, and the word services use for them. */
const things: [string, string][] = [
  ['may lanh', 'may lanh'], ['dieu hoa', 'may lanh'], ['tu lanh', 'tu lanh'], ['tu dong', 'tu lanh'], ['may giat', 'may giat'],
  ['hut mui', 'bep'], ['bep', 'bep'], ['lo vi song', 'lo vi song'], ['tivi', 'tv'], ['tv', 'tv'], ['loa', 'loa'], ['camera', 'camera'],
  ['wifi', 'internet'], ['khoa', 'khoa'], ['sofa', 'sofa'], ['nem', 'nem'], ['rem', 'rem'], ['tham', 'tham'], ['may bom', 'bom nuoc'], ['o cam', 'o cam'],
]

const hasWord = (text: string, word: string) => ` ${foldText(text).replace(/[^a-z0-9]+/g, ' ')} `.includes(` ${word} `)
const thingIn = (text: string) => things.find(([name]) => hasWord(text, name))?.[1]

const describes = (service: Service, thing: string) => hasWord(`${service.title} ${service.description}`, thing)

/** Services that suit any appliance. */
const general = ['appliance-maintenance', 'repair-electronics']

/** The service for a device or reminder: same kind of work on the same thing, else general care. */
export function suggestService(services: Service[], domain: string, text: string): Service | undefined {
  const thing = thingIn(text)
  const candidates = services.filter((item) => item.domain === domain)
  const exact = thing && (candidates.find((item) => hasWord(item.title, thing)) ?? candidates.find((item) => describes(item, thing)))
  return exact || candidates.find((item) => general.includes(item.id)) || services.find((item) => item.id === general[0]) || candidates[0]
}

/** Whether a service can still be about that device, so the link to it is kept when the customer picks another one. */
export function suitsDevice(service: Service, text: string) {
  const thing = thingIn(text)
  return general.includes(service.id) || Boolean(thing && describes(service, thing))
}
