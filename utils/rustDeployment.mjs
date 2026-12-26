// Only the tested Rust branches can enable the fixed upstream.
export function rustDeployment(environment, branch) {
  if (environment === 'production') return branch === 'main'
  return environment === 'preview' && ['dev-rust', 'staging-rust', 'main'].includes(branch)
}

export function rustHost(host) {
  return ['matriq-utbk.id', 'www.matriq-utbk.id'].includes(host)
    || /^[a-z0-9-]+\.vercel\.app$/.test(host || '')
}
