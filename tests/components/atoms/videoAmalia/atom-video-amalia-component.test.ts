import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import AtomVideoAmalia from '@/components/atoms/videoAmalia/AtomVideoAmalia.vue'
import {ref} from "vue";
import {createI18n} from "vue-i18n";

const consumeTimecodeMock = vi.fn(() => 456)
const unixToTimestampMock = vi.fn(() => 789)
const updateCurrentTcMock = vi.fn()
vi.mock('#imports', () => ({
  useService: () => ({
    $application: {
      timestampToUnix: vi.fn(),
      unixToTimestamp: unixToTimestampMock
    }
  })
}))

vi.mock('~/composables/usePlayer',()=>({
  usePlayer: ()=>({
      createPlayer: vi.fn(() => document.createElement('div')),
      updateCurrentTc: updateCurrentTcMock,
      callSeek: vi.fn(() => 123.456)
  })
})
)


vi.mock('@/components/atoms/videoAmalia/atom-video-amalia-component.ts', () => ({
  initAmaliaPlayer: vi.fn(() => ({
    player: document.createElement('div'),
    seek: vi.fn(),
    handleRewindTimecode: vi.fn(),
    destroy: vi.fn(),
  })),
}))

vi.mock('@/composables/useTimecodeHistory', () => ({
  default: () => ({
    getHistory: ref([{ tcin: 1000 }, { tcin: 2000 }]),
    consumeTimecode: consumeTimecodeMock

  }),
}));

global.fetch = vi.fn(() =>
  Promise.resolve({
    text: () => Promise.resolve('test')
  })
) as any

const i18n = createI18n({
  legacy: false,
  locale: 'fr'
})

describe('AtomVideoAmalia', () => {
  let wrapper: any

  beforeEach(async () => {
    wrapper = mount(AtomVideoAmalia, {
      props: {
        media_params: {
          thumbnail_base_url: '/thumbs',
          download_base_url: '/download',
          waveform_base_url: '/waveform'},
        locals: [
          { tcin: 1000 },
          { tcin: 2000 },
          { tcin: 3000 }
        ],
        videoSrc: 'https://example.com/stream.m3u8?typemedia=audio'
      },
      global: {
        stubs: ['Button'],
        plugins: [i18n]
      }
    })
    await new Promise(resolve => setTimeout(resolve, 50))

  })

  it('renders player div', () => {
    expect(wrapper.find('#PLAYER').exists()).toBe(true)
  })

  it('has visibleRight initially set to false', () => {
    wrapper = mount(AtomVideoAmalia, {
      props: {
        media_params: {
          thumbnail_base_url: '/thumbs',
          download_base_url: '/download',
          waveform_base_url: '/waveform'},
        videoSrc: 'https://example.com/stream.m3u8?typemedia=audio'
      },
      global: {
        stubs: ['Button'],
        plugins: [i18n]
      }
    })
    expect(wrapper.vm.visibleRight).toBe(false)
  })

  it('exposes seek and handleRewindTimecode', () => {
    expect(wrapper.vm.seek).toBeInstanceOf(Function)
    expect(wrapper.vm.handleRewindTimecode).toBeTruthy()
  })

  it('emits timecode-update when seek is called', async () => {
    wrapper.vm.seek()
    await nextTick()
    expect(wrapper.emitted('timecode-update')).toBeTruthy()
  })

  it('calls handleRewindTimecode on button click', async () => {

    wrapper = mount(AtomVideoAmalia, {
      props: {
        withTC:true,
        media_params: {
          thumbnail_base_url: '/thumbs',
          download_base_url: '/download',
          waveform_base_url: '/waveform'},
        videoSrc: 'https://example.com/stream.m3u8?typemedia=video'
      },
      global: {
        stubs: ['Button'],
        plugins: [i18n]
      }
    })
    const rewindButton = wrapper.get('[data-testid="rewind-btn"]')
    await rewindButton.trigger('click')
    expect(wrapper.vm.handleRewindTimecode).toBeDefined()
  })

  it('calls seek method on click in player area', async () => {
    wrapper = mount(AtomVideoAmalia, {
      props: {
        media_params: {
          thumbnail_base_url: '/thumbs',
          download_base_url: '/download',
          waveform_base_url: '/waveform'},
        locals: [
          { tcin: 1000 },
          { tcin: 2000 },
          { tcin: 3000 }
        ],
        videoSrc: 'https://example.com/stream.m3u8?typemedia=video'
      },
      global: {
        stubs: ['Button'],
        plugins: [i18n]
      }
    })
    await new Promise(resolve => setTimeout(resolve, 50))
    const seek = vi.spyOn(wrapper.vm, 'seek')
    await wrapper.find('#PLAYER').trigger('click')
    expect(seek).toHaveBeenCalled()
  })



  it('fetches and sets dynamicSrc correctly', async () => {
    wrapper = mount(AtomVideoAmalia, {
    props: {
      locals: [
        { tcin: 1000 },
        { tcin: 2000 },
        { tcin: 3000 }
      ],
      videoSrc: 'https://example.com/stream.m3u8?typemedia=video',
      media_type:MediaType.HLS
    },
    global: {
      stubs: ['Button'],
      plugins: [i18n]
    }
  })
    await new Promise(resolve => setTimeout(resolve, 50))
    const expectedSrc = `data:application/vnd.apple.mpegurl;base64,test`

    expect(wrapper.vm.dynamicSrc).toBe(expectedSrc)
    expect(fetch).toHaveBeenCalledWith('https://example.com/stream.m3u8?typemedia=video')
  })

  it('recrée le player quand visibleRight devient false', async () => {

    const vm: any = wrapper.vm
    vm.categories = ref([
      { name: 'Avance', key: 'forward' },
      { name: 'Retour', key: 'backward' }
    ])

    vm.visibleRight = true
    vm.visibleRight = false

    await nextTick()

    expect(vm.categories.length).toBe(2)

  })

  describe('Picture-in-Picture (Document PiP)', () => {
    let fakePipWindow: any
    let pagehideHandler: (() => void) | undefined
    let resizeHandler: (() => void) | undefined

    const mountVideoComponent = async () => {
      const w = mount(AtomVideoAmalia, {
        props: {
          media_params: {},
          locals: [{ tcin: 1000 }, { tcin: 2000 }, { tcin: 3000 }],
          videoSrc: 'https://example.com/stream.m3u8?typemedia=video'
        },
        global: {
          stubs: ['Button'],
          plugins: [i18n]
        },
        attachTo: document.body
      })
      await new Promise(resolve => setTimeout(resolve, 50))
      return w
    }

    const enablePipApi = () => {
      fakePipWindow = {
        document: {
          head: document.createElement('head'),
          body: document.createElement('body')
        },
        addEventListener: vi.fn((event: string, handler: () => void) => {
          if (event === 'pagehide') pagehideHandler = handler
          if (event === 'resize') resizeHandler = handler
        }),
        removeEventListener: vi.fn(),
        close: vi.fn()
      }
      ;(window as any).documentPictureInPicture = {
        requestWindow: vi.fn(() => Promise.resolve(fakePipWindow))
      }
    }

    afterEach(() => {
      delete (window as any).documentPictureInPicture
      pagehideHandler = undefined
      resizeHandler = undefined
      vi.restoreAllMocks()
    })

    it('hides the PiP button when the API is unsupported', async () => {
      delete (window as any).documentPictureInPicture
      const w = await mountVideoComponent()
      expect(w.vm.isPipSupported).toBe(false)
      expect(w.find('[data-testid="pip-btn"]').exists()).toBe(false)
    })

    it('shows the PiP button when the API is supported', async () => {
      enablePipApi()
      const w = await mountVideoComponent()
      expect(w.vm.isPipSupported).toBe(true)
      expect(w.find('[data-testid="pip-btn"]').exists()).toBe(true)
    })

    it('opens a PiP window and moves the player div into it', async () => {
      enablePipApi()
      const w = await mountVideoComponent()

      await w.vm.togglePip()
      await nextTick()

      expect((window as any).documentPictureInPicture.requestWindow).toHaveBeenCalled()
      expect(w.vm.isPipActive).toBe(true)
      // la div #PLAYER a ete deplacee hors du document principal, dans la fenetre PiP
      expect(fakePipWindow.document.body.querySelector('#PLAYER')).not.toBeNull()
    })

    it('restores the player div in place when the PiP window closes', async () => {
      enablePipApi()
      const w = await mountVideoComponent()
      const originalParent = w.find('#PLAYER').element.parentElement

      await w.vm.togglePip()
      await nextTick()
      expect(fakePipWindow.document.body.querySelector('#PLAYER')).not.toBeNull()

      // simule la fermeture de la fenetre PiP par l'utilisateur
      pagehideHandler?.()
      await nextTick()

      expect(w.vm.isPipActive).toBe(false)
      expect(originalParent?.querySelector('#PLAYER')).not.toBeNull()
    })

    it('closes the PiP window when toggled while active', async () => {
      enablePipApi()
      const w = await mountVideoComponent()

      await w.vm.togglePip()
      await nextTick()
      expect(w.vm.isPipActive).toBe(true)

      await w.vm.togglePip()
      expect(fakePipWindow.close).toHaveBeenCalled()
    })

    it('forwards a resize from the PiP window to the main window', async () => {
      enablePipApi()
      const w = await mountVideoComponent()
      const dispatchSpy = vi.spyOn(window, 'dispatchEvent')

      await w.vm.togglePip()
      await nextTick()

      // un ecouteur resize a bien ete attache a la fenetre PiP
      expect(resizeHandler).toBeTypeOf('function')

      // redimensionner la fenetre PiP reemet un resize sur la fenetre principale
      resizeHandler?.()
      expect(dispatchSpy).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'resize' })
      )
    })

    it('removes the PiP resize listener when the player is restored', async () => {
      enablePipApi()
      const w = await mountVideoComponent()

      await w.vm.togglePip()
      await nextTick()
      const attachedHandler = resizeHandler

      // simule la fermeture de la fenetre PiP
      pagehideHandler?.()
      await nextTick()

      expect(fakePipWindow.removeEventListener).toHaveBeenCalledWith('resize', attachedHandler)
    })
  })
})
