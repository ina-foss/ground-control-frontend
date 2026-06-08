import tailwindcss from '@tailwindcss/vite'
import { DSINAPreset } from './theme/dsina-preset'

export default defineNuxtConfig({
  imports: {
    autoImport: true,
    dirs: [
      '~/api/generate/',
      '~/types'
    ]
  },
  components:{
    dirs : [
      {
        path: "~/components",
        pathPrefix: false,
        global: true
      },
    ]
  },
  vue: {
    compilerOptions: {
      isCustomElement: (tag) => tag.includes('-') && !tag.startsWith('router') && !tag.startsWith('atom')
    },
  },
  ssr: false,
  nitro: {
    compatibilityDate: '2026-01-02'
  },
  app: {
    pageTransition: {name: 'page', mode: 'in-out'},
    head: {
      meta: [
        { name: 'build-version', content: new Date().toISOString() },
        { name: "Cache-Control", content: "no-cache, no-store, must-revalidate" },
        { name: "Expires", content: "0" },
        { name: "Pragma", content: "no-cache" }
      ]
    }
  },
  devtools: {
    enabled: true,

    timeline: {
      enabled: true
    }
  },
  css: [
    '~/assets/css/fonts.css',
    '~/assets/css/app.css'
  ],
  plugins: [
    '~/directives/v-safe-html.ts',
    '~/plugins/error-handler.ts'
  ],
  runtimeConfig: {
    public: {}
  },
  vite:{
    plugins: [tailwindcss()],
  },
  modules: [ '@nuxtjs/color-mode', '@primevue/nuxt-module', '@pinia/nuxt', '@nuxt/eslint', '@nuxtjs/i18n'],
  colorMode: {
    classSuffix: '',
  },
  primevue: {
    options: {
      pt: {
        datatable: {
          columnTitle: {
            style: 'font-style: bold'
          },
        },
      },
      theme: {
        preset: DSINAPreset,
        options: {
          darkModeSelector: ".dark",
        },
      }
    },
    components: {
      include: '*',
      exclude: ['Chart', 'Editor', 'Form', 'FormField']
    }
  },
  eslint: {
    stylistic: true,
    files: './**/*.{ts,js,vue}'
  },
  i18n: {
    defaultLocale: 'fr',
    langDir: "locales/",
    locales: [
      { code: 'fr', iso: 'fr-FR', name: 'Français (France)',file: 'fr.json'},
      { code: 'en', iso: 'en-US', name: 'English',file: 'en.json'}
    ],
    vueI18n: './i18n.config.ts'
  }

})
