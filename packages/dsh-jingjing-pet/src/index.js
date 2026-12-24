/* Plugin wiring: dictionaries, shared store, and the two surfaces. */

const __testExports = {
  ...__coreExports,
  UI_ZH,
  UI_EN,
  SPEECH_LINES,
  FACE_EXPRESSIONS,
  PetSprite,
  PetPortrait,
  ThreePet,
  Whale3D,
  WhaleGallery3D,
  JJ_WHALE_VIEW_IDS,
  jjWhaleViewWeights,
  jjWhaleIdleTurn,
  JJ_GALLERY_FRONT_IDS,
  JJ_GALLERY_FRONT_SOURCES,
  JJ_GALLERY_TURN_IDS,
  JJ_GALLERY_TURN_SOURCES,
  jjGalleryRotationLayers,
  jjGalleryRotationWeights,
  jjGalleryFrontPose,
  jjGalleryIdleTurn,
};

const name = NS;
const inject = ['slots', 'locale'];

function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { zh: UI_ZH, en: UI_EN }), 'jingjing: dictionaries');
  const t = ctx.locale.bind(NS);
  const localeApi = ctx.locale;
  const store = createStore();
  ctx.effect(() => () => store.dispose(), 'jingjing: store');

  function PetHost() {
    return h(PetOverlay, { store, t, localeApi });
  }

  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'dsh-jingjing-pet',
    order: 20,
  }, PetHost));
}

return {
  name,
  inject,
  apply,
  __test: __testExports,
};
