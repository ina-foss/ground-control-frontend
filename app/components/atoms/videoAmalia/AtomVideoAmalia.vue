<template>
  <Drawer
v-model:visible="visibleRight"  :header="t('player.config.title')" position="left"
           class="shadow-xl rounded-lg border border-gray-300 dark:border-surface-700"  :style="{ height: '35vh', width:'fit-content', marginLeft: '18px',marginTop:'310px' }">
    <div class="card flex justify-center">
      <div class="flex flex-col gap-4">
        <div v-for="category of categories" :key="category.key" class="flex items-center gap-2">
          <Checkbox v-model="selectedCategories" :input-id="category.key" name="category" :value="category.key" />
          <label :for="category.key">{{ category.name }}</label>
        </div>
      </div>
    </div>
  </Drawer>
  <div class="relative w-full">
    <div
      id="PLAYER"
      ref="myplayer"
      class="rounded-t-lg h-auto aspect-video w-full overflow-hidden"
      :class="{ 'player-fullscreen': isFullscreen }"
      @click="seek()"
    />
    <Button
      v-if="isPipSupported"
      v-tooltip="isPipActive ? t('player.actions.exitPictureInPicture') : t('player.actions.enterPictureInPicture')"
      class="pip-btn flex absolute z-10"
      rounded
      :icon="isPipActive ? 'pi pi-window-minimize' : 'pi pi-external-link'"
      data-testid="pip-btn"
      @click="togglePip()"
    />
  </div>
  <div  ref="actionsRef" class="w-full flex justify-between bg-grey-150">
    <Button
      data-testid="rewind-btn"
      text
      :disabled="!showRollback"
      :label="t('player.actions.lastTimecode')"
      style="color: #212529 !important;"
      @click="handleRewindTimecode()"
    >
      <template #icon>
        <img
          src="/icons/icons-svg/icons-svg/timeIcon.svg"
          alt="Time Icon"
          class="btn-svg-icon icon-color"
        >
      </template>
    </Button>
    <Button
      v-tooltip="isCompact ? t('player.actions.configButton') : null"
      class="player-btn"
      text
      :label="isCompact ? '' : t('player.actions.configButton')"
      style="color: #212529 !important;"
      @click="visibleRight = true"
    >
      <template #icon>
        <img
          src="/icons/icons-svg/icons-svg/vector.svg"
          alt="Vector Icon"
          class="btn-svg-icon icon-color"
        >
      </template>
    </Button>
  </div>
</template>


<script src="./atom-video-amalia-component.ts" >
</script>
<style scoped>
.btn-svg-icon {
  width: 24px;
  height: 24px;
}
.icon-color {
  filter: brightness(0);

}
.player-btn {
  justify-content: center;
  min-width: 40px;
}

.pip-btn {
  background-color: rgba(0, 0, 0, 0.5) !important;
  color: #fff !important;
  border: none !important;
  position: absolute;
  top: 50px;
  right: 10px;
}

.pip-btn:hover {
  background-color: rgba(0, 0, 0, 0.7) !important;
}
</style>

<!--
  Non scoped : amalia-player est cree en JS (document.createElement) et ne porte
  donc pas l'attribut data-v-* du scope.
-->
<style>
/* Plein ecran : c'est #PLAYER qui est passe en plein ecran par le composant
   (cf. onFullscreenControlClick), pas le div interne au shadow DOM d'Amalia.
   :is() est permissif : un selecteur inconnu du moteur y est ignore, alors qu'il
   invaliderait toute une liste separee par des virgules. */
#PLAYER:is(.player-fullscreen, :fullscreen, :-webkit-full-screen) {
  position: relative !important;
  display: flex !important;
  flex-direction: column !important;
  width: 100vw !important;
  height: 100vh !important;
  min-width: 100vw !important;
  min-height: 100vh !important;
  max-width: none !important;
  max-height: none !important;
  aspect-ratio: auto !important;
  overflow: hidden !important;
  border: 0 !important;
  box-sizing: border-box;
  background: #000;
}

/* Le web component prend la place restante : la control bar reste visible en dessous */
#PLAYER:is(.player-fullscreen, :fullscreen, :-webkit-full-screen) > amalia-player {
  position: relative !important;
  z-index: 1;
  flex: 1 1 auto !important;
  width: 100% !important;
  min-height: 0 !important;
  height: auto !important;
}
</style>
