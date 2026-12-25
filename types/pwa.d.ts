export {}
declare module "vue" {
  interface ComponentCustomProperties {
    $matriqPwa: {
      offline: boolean
      protectedSession: boolean
      standalone: boolean
      waiting: ServiceWorker | null
      prompt: Event | null
      install(): Promise<void>
      update(): void
    }
  }
}
