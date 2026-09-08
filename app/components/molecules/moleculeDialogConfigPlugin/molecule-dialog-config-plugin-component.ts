import { defineComponent, ref, computed } from 'vue'
import { useI18n } from '#imports';
import { useToast } from 'primevue/usetoast'
import _ from 'lodash'
import {Plugin} from "~/api/generate"

export default defineComponent({
  name: 'MoleculeDialogConfigPlugin',

  props: {
    visible: {
      type: Boolean,
      required: true
    },
    stepId: {
      type: Number,
      required: true
    },
    title: {
      type: String,
      default: ''
    },
    /** ID du plugin existant à remplacer (mode édition) */
    pluginId: {
      type: Number,
      default: null
    },
    /** JSON initial pour pré-remplir l'éditeur (mode édition) */
    initialJson: {
      type: Object as PropType<Record<string, any>>,
      default: null
    }
  },

  emits: ['update:visible', 'select', 'plugin-created'],

  setup(props, { emit }) {
    const { stepId, pluginId } = props
    const { t } = useI18n()
    const templateRef = ref()
    const fileData = ref<File[]>([])
    const isUploadEnabled = computed(() => fileData.value.length > 0)
    const { $handleApiError } = useNuxtApp();
    const toast = useToast();
    // État de chargement pendant la création (bouton "Configurer" en loading).
    const isConfiguring = ref(false)

    // ─── Active tab — bascule sur "manual" si édition ─────────────────
    const activeTab = ref<'upload' | 'manual'>(props.initialJson ? 'manual' : 'upload')

    // ─── Editor JSON — pré-rempli depuis initialJson si édition ──────
    const editorJson = ref<Record<string, any>>(
      props.initialJson ? _.cloneDeep(props.initialJson) : {}
    )

    // ─── Upload tab helpers ───────────────────────────────────────────
    const removeFile = (index: number, callback: Function) => {
      callback(index)
      fileData.value.splice(index, 1)
    }

    const formatSize = (size: number) => {
      if (size < 1024) return `${size} B`
      return `${Math.round(size / 1024)} KB`
    }

    const onSelect = async (event: any) => {
      const files: File[] = event?.files ?? []
      fileData.value = files
      emit('select', files)

      // Pre-fill the manual editor with the uploaded JSON
      if (files.length) {
        try {
          const text = await files[0].text()
          editorJson.value = JSON.parse(text)
        }
        catch {
          // Not valid JSON — ignore pre-fill
        }
      }
    }

    // ─── Injecter step_id (et supprimer l'id existant lors d'un remplacement) ─
    function injectStepId(data: Record<string, any>) {
      delete data.id
      data.step_id = stepId
      if (data.children?.length) {
        data.children.forEach((child: any) => {
          delete child.id
          child.step_id = stepId
        })
      }
    }

    // ─── Créer un plugin depuis un seul fichier ───────────────────────
    // Parse + validation + création. Lève en cas d'erreur (JSON invalide ou API).
    const createPluginFromFile = async (file: File): Promise<void> => {
      const text = await file.text()
      const jsonData = JSON.parse(text)
      injectStepId(jsonData)
      await Plugin.createPluginPluginPost({ body: jsonData })
    }

    // ─── Réinitialise l'uploader (fichiers + composant FileUpload) ─────
    const resetUploader = () => {
      fileData.value = []
      templateRef.value?.clear?.()
    }

    // ─── Configure from Upload tab (mono ou multi-fichiers) ────────────
    const onConfigureFromUpload = async () => {
      if (!fileData.value.length) return;

      const files = [...fileData.value];
      isConfiguring.value = true;

      let anySuccess = false;

      try {
        await Promise.all(
          files.map(async (file) => {
            try {
              await createPluginFromFile(file);
              anySuccess = true;
              toast.add({
                severity: 'success',
                summary: file.name,
                detail: t('plugin.dialog.createSuccess'),
                life: 4000,
              });
            } catch (error: any) {
              console.error(`Failed to configure plugin from upload (${file.name}):`, error);
              $handleApiError(error)
            }
          }),
        );

        if (anySuccess) {
          emit('plugin-created');
          resetUploader();
          emit('update:visible', false);
        }
      } finally {
        isConfiguring.value = false;
      }
    }
    // ─── Configure depuis l'éditeur (création ou remplacement) ──────
    const onConfigureFromEditor = async () => {
      isConfiguring.value = true
      try {
        const jsonData = JSON.parse(JSON.stringify(editorJson.value));
        injectStepId(jsonData);
        if(pluginId != null){
          await Plugin.updatePluginPluginPluginIdPatch({
            path: { plugin_id: pluginId },
            body: jsonData,
          })
        }
        else{
          await Plugin.createPluginPluginPost({body:jsonData})
        }
        emit('plugin-created');
        emit('update:visible', false);
      }
      catch (error: any) {
        console.error('Failed to configure plugin from editor:', error)
        $handleApiError(error)
      }
      finally {
        isConfiguring.value = false
      }
    }

    return {
      templateRef,
      fileData,
      activeTab,
      editorJson,
      onSelect,
      removeFile,
      formatSize,
      t,
      isUploadEnabled,
      isConfiguring,
      onConfigureFromUpload,
      onConfigureFromEditor
    }
  }
})
