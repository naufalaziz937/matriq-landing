import { stages } from '../../utils/funnel'
export default defineEventHandler((event) => {
  const host = getRequestHeader(event, 'host')
  if (!useRuntimeConfig(event).public.rustBranchPreview || !['matriq-rust.vercel.app','matriqedu.vercel.app'].includes(host || '')
    || getRequestHeader(event, 'origin') !== 'https://' + host) {
    throw createError({ statusCode: 403 })
  }

  // Never log request bodies, page URLs, cookies or arbitrary header text.
  const stage = stages.find(value => value === getRequestHeader(event, 'x-matriq-stage'))
  if (stage) {
    console.info('learning-stage', stage)
    return sendNoContent(event)
  }
  const match = /^(LCP|CLS|INP)=(\d{1,6}(?:\.\d{1,4})?)$/.exec(getRequestHeader(event, 'x-web-vital') || '')
  if (!match || Number(match[2]) > (match[1] === 'CLS' ? 100 : 600000)) {
    throw createError({ statusCode: 400 })
  }
  console.info('web-vital', { metric: match[1], value: Number(match[2]) })
  return sendNoContent(event)
})
