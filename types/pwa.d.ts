export {}
declare module "vue" {
  interface ComponentCustomProperties {
    $matriqPwa: {
      offline: boolean
      protectedSession: boolean
      waiting: ServiceWorker | null
      update(): void
    }
  }
}
