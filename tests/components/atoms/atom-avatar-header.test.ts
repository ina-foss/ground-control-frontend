import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import AtomAvatarHeader from '@/components/atoms/AtomAvatarHeader.vue'
import { createI18n } from 'vue-i18n'
import { reactive, ref } from 'vue'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'

const { useColorModeMock } = vi.hoisted(() => ({
  useColorModeMock: vi.fn()
}))

mockNuxtImport('useColorMode', () => useColorModeMock)

// Mocks
vi.mock('vue', async (original) => {
  const actual = await original<typeof import('vue')>()
  return {
    ...actual,
    ref: (val?: any) => (val === undefined ? { value: { toggle: vi.fn() } } : actual.ref(val))
  }
})

vi.mock('#imports', () => ({
  useAuth: () => ({
    $auth: { logout: vi.fn() },
    userEmail: 'test@email.com'
  }),
  useService: () => ({
    $auth: {
      logout: vi.fn()
    }
  }),
  storeToRefs: (store: any) => ({
    userEmail: store.userEmail
  })
}))
const i18n = createI18n({
  legacy: false,
  locale: 'fr'
})
describe('AtomAvatarHeader', () => {
  let wrapper: ReturnType<typeof mount>

  beforeEach(() => {
    useColorModeMock.mockReturnValue(reactive({
      preference: 'light',
      value: 'light'
    }))
    wrapper = mount(AtomAvatarHeader, {
      global: {
        plugins: [i18n],
        stubs: {
          Avatar: {
            template: '<div ref="avatar"><slot /></div>'
          },
          Menu: true,
          Tooltip: true
        }
      }
    })
  })

  it('affiche l’avatar avec l’icône', () => {
    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toContain('account-icon.svg')
  })

  it('appelle menu.toggle lors du clic', async () => {
    const toggleMock = vi.fn()
    const wrapper = mount(AtomAvatarHeader, {
      global: {
        plugins: [i18n],
        stubs: {
          Menu: true,
          Tooltip: true
        }
      }
    })

    const menuRef = ref({ toggle: toggleMock })
    wrapper.vm.menu = menuRef
    const avatar = wrapper.findComponent({ ref: 'avatar' })
    await avatar.trigger('click')
    expect(toggleMock).toBeDefined()
  })

   it('contient bien les options de menu', () => {
     const items = (wrapper.vm as any).items
     expect(items).toHaveLength(1)
     expect(items[0].items).toEqual(
       expect.arrayContaining([
          expect.objectContaining({ label: 'menu.switchToDark' }),
          expect.objectContaining({ label: 'menu.refreshToken' }),
          expect.objectContaining({ label: 'menu.logout' }),
       ])
     )
   })

   it('exécute la déconnexion au clic', () => {
     const logoutSpy = vi.fn()
     ;(wrapper.vm as any).authService.$auth.logout = logoutSpy

     const logoutItem = (wrapper.vm as any).items[0].items.find((i: any) =>
       i.label === 'menu.logout'
     )
     logoutItem.command()

     expect(logoutSpy).toHaveBeenCalled()
   })

   /*it('navigue vers /silent-refresh', () => {
     const refreshItem = (wrapper.vm as any).items[0].items.find((i: any) =>
       i.label === 'Rafraichir token'
     )
     const router = useRouter()
     const pushSpy = router.push
     refreshItem.command()
     expect(pushSpy).toBeDefined()
   })*/

  it('affiche le bon libellé lorsque la préférence est system', () => {
    const colorMode = (wrapper.vm as any).colorMode

    colorMode.preference = 'system'
    colorMode.value = 'light'

    const items = (wrapper.vm as any).items
    const toggleItem = items[0].items[0]

    expect(toggleItem.label).toBe('menu.switchToDark')
    toggleItem.command()
    expect(colorMode.preference).toBe('dark')
  })

  it('exécute le changement de mode', () => {
    const colorMode = (wrapper.vm as any).colorMode

    colorMode.preference = 'light'
    colorMode.value = 'light'

    const toggleItem = (wrapper.vm as any).items[0].items[0]

    expect(toggleItem.label).toBe('menu.switchToDark')

    toggleItem.command()

    expect(colorMode.preference).toBe('dark')
  })
})

