/* The full settings surface, shown in the in-app modal. */

function Switch({ checked, onChange, label }) {
  return h('button', {
    type: 'button',
    className: 'jj-switch',
    role: 'switch',
    'aria-checked': checked ? 'true' : 'false',
    'aria-label': label,
    onClick: () => onChange(!checked),
  }, h('span', { className: 'jj-switch-knob', 'aria-hidden': true }));
}

function FeatureRow({ t, titleKey, descKey, checked, onToggle, compact = false }) {
  return h('div', { className: `jj-row jj-row--toggle${compact ? ' jj-row--compact' : ''}` },
    h('div', { className: 'jj-row-text' },
      h('div', { className: 'jj-row-title' }, t(titleKey)),
      compact ? null : h('div', { className: 'jj-row-desc' }, t(descKey))),
    h('div', { className: 'jj-row-actions' },
      h(Switch, { checked, onChange: onToggle, label: t(titleKey) })));
}

function ValueRow({ t, titleKey, descKey, children, headExtra }) {
  return h('div', { className: 'jj-row jj-row--value' },
    h('div', { className: 'jj-row-head' },
      h('div', { className: 'jj-row-text' },
        h('div', { className: 'jj-row-title' }, t(titleKey)),
        descKey ? h('div', { className: 'jj-row-desc' }, t(descKey)) : null),
      headExtra || null),
    h('div', { className: 'jj-row-body' }, children));
}

function OptionButton({ active, disabled, onClick, icon, children, className, oldTitle }) {
  return h('button', {
    type: 'button',
    role: 'radio',
    className: `jj-option${active ? ' is-active' : ''}${className ? ` ${className}` : ''}`,
    'aria-checked': active ? 'true' : 'false',
    disabled: !!disabled,
    onClick,
  }, icon || null, h('span', {
    className: 'inner-title',
    'data-old-title': oldTitle || undefined,
  }, children));
}

function SettingsContent({ store, t, localeApi }) {
  const state = useStoreState(store);
  useLocaleState(localeApi);
  const settings = state.settings;
  const palette = resolvePalette(settings);
  const logo = resolveLogo(settings);
  const logoInfo = settings.outfit.logo;
  const colorInfo = settings.outfit.color;
  const artMode = resolveArtMode(settings);
  const status = settings.userStatus.value;
  const [resetArmed, setResetArmed] = React.useState(false);
  const [resetDone, setResetDone] = React.useState(false);
  const resetTimer = React.useRef(null);

  React.useEffect(() => () => {
    if (resetTimer.current) window.clearTimeout(resetTimer.current);
  }, []);

  function clearResetTimer() {
    if (resetTimer.current) {
      window.clearTimeout(resetTimer.current);
      resetTimer.current = null;
    }
  }

  function handleReset() {
    if (!resetArmed) {
      clearResetTimer();
      setResetDone(false);
      setResetArmed(true);
      resetTimer.current = window.setTimeout(() => setResetArmed(false), 3400);
      return;
    }
    clearResetTimer();
    setResetArmed(false);
    store.reset();
    setResetDone(true);
    resetTimer.current = window.setTimeout(() => setResetDone(false), 2800);
  }

  function toggleFeature(path, next) {
    store.setSwitch(path, next);
  }

  function handleStatusClick(value) {
    store.setUserStatus(value);
  }

  const artCurrentKey = artMode === 'original' ? 'row.art.currentOriginal'
    : artMode === 'gallery' ? 'row.art.currentGallery'
      : artMode === 'card' ? 'row.art.currentCard'
        : 'row.art.currentHanddrawn';

  const artRows = [
    h(ValueRow, {
      key: 'artMode', t, titleKey: 'row.art.title',
      headExtra: h('span', { className: 'jj-art-badge' }, t(artCurrentKey)),
    }, h('div', { className: 'jj-art-grid', role: 'radiogroup', 'aria-label': t('aria.art') },
      h(OptionButton, {
        active: artMode === 'original',
        oldTitle: t('row.art.originalOld'),
        onClick: () => store.setValue('art', 'original'),
      }, t('row.art.original')),
      h(OptionButton, {
        active: artMode === 'gallery',
        oldTitle: t('row.art.galleryOld'),
        onClick: () => store.setValue('art', 'gallery'),
      }, t('row.art.gallery')),
      h(OptionButton, {
        active: artMode === 'card',
        oldTitle: t('row.art.cardOld'),
        onClick: () => store.setValue('art', 'card'),
      }, t('row.art.card')),
      h(OptionButton, {
        active: artMode === 'handdrawn',
        oldTitle: t('row.art.handdrawnOld'),
        onClick: () => store.setValue('art', 'handdrawn'),
      }, t('row.art.handdrawn')))),
  ];

  const interactionRows = [
    h(FeatureRow, {
      key: 'speech', t, titleKey: 'row.speech.title', descKey: 'row.speech.desc',
      checked: settings.speech.enabled,
      onToggle: (next) => toggleFeature('speech', next),
      compact: true,
    }),
    h(FeatureRow, {
      key: 'petting', t, titleKey: 'row.petting.title', descKey: 'row.petting.desc',
      checked: settings.petting.enabled,
      onToggle: (next) => toggleFeature('petting', next),
      compact: true,
    }),
    artMode === 'handdrawn' ? h(FeatureRow, {
      key: 'tailWag', t, titleKey: 'row.tailWag.title', descKey: 'row.tailWag.desc',
      checked: settings.tailWag.enabled,
      onToggle: (next) => toggleFeature('tailWag', next),
      compact: true,
    }) : null,
    h(FeatureRow, {
      key: 'mood', t, titleKey: 'row.mood.title', descKey: 'row.mood.desc',
      checked: settings.mood.enabled,
      onToggle: (next) => toggleFeature('mood', next),
      compact: true,
    }),
    h(ValueRow, {
      key: 'speechFreq', t, titleKey: 'row.speechFreq.title', descKey: 'row.speechFreq.desc',
    }, h('div', { className: 'jj-options', role: 'radiogroup', 'aria-label': t('row.speechFreq.title') },
      FREQUENCY_IDS.map((id) => h(OptionButton, {
        key: id,
        active: settings.speech.frequency.value === id,
        onClick: () => store.setValue('speech.frequency', id),
      }, t(`freq.${id}`))))),
  ];

  const fxRows = [
    h(FeatureRow, {
      key: 'bubbles', t, titleKey: 'row.bubbles.title', descKey: 'row.bubbles.desc',
      checked: settings.bubbles.enabled,
      onToggle: (next) => toggleFeature('bubbles', next),
      compact: true,
    }),
    h(FeatureRow, {
      key: 'thoughts', t, titleKey: 'row.thoughts.title', descKey: 'row.thoughts.desc',
      checked: settings.thoughts.enabled,
      onToggle: (next) => toggleFeature('thoughts', next),
      compact: true,
    }),
    h(FeatureRow, {
      key: 'hearts', t, titleKey: 'row.hearts.title', descKey: 'row.hearts.desc',
      checked: settings.hearts.enabled,
      onToggle: (next) => toggleFeature('hearts', next),
      compact: true,
    }),
    h(FeatureRow, {
      key: 'actions', t, titleKey: 'row.actions.title', descKey: 'row.actions.desc',
      checked: settings.actions.enabled,
      onToggle: (next) => toggleFeature('actions', next),
      compact: true,
    }),
  ];
  if (settings.actions.enabled) {
    fxRows.push(h(ValueRow, {
      key: 'actionCurrent', t, titleKey: 'row.actionCurrent.title', descKey: 'row.actionCurrent.desc',
    }, h('div', { className: 'jj-options', role: 'radiogroup', 'aria-label': t('row.actionCurrent.title') },
      ACTION_IDS.map((id) => h(OptionButton, {
        key: id,
        active: settings.actions.current.value === id,
        icon: h('span', { className: 'jj-action-icon' }, h(Icon, { name: id === 'dance' ? 'sparkle' : id === 'run' ? 'wind' : 'flower', size: 14 })),
        onClick: () => store.setValue('actions.current', id),
      }, t(`action.${id}`))))));
  }

  const extraRows = [
    h(FeatureRow, {
      key: 'routine', t, titleKey: 'row.routine.title', descKey: 'row.routine.desc',
      checked: settings.extras.routine.enabled,
      onToggle: (next) => toggleFeature('extras.routine', next),
      compact: true,
    }),
    h(FeatureRow, {
      key: 'sound', t, titleKey: 'row.sound.title', descKey: 'row.sound.desc',
      checked: settings.extras.sound.enabled,
      onToggle: (next) => toggleFeature('extras.sound', next),
      compact: true,
    }),
    h(FeatureRow, {
      key: 'feeding', t, titleKey: 'row.feeding.title', descKey: 'row.feeding.desc',
      checked: settings.extras.feeding.enabled,
      onToggle: (next) => toggleFeature('extras.feeding', next),
      compact: true,
    }),
  ];

  const displayRows = [
    h(FeatureRow, {
      key: 'keepEntry', t, titleKey: 'row.keepEntry.title', descKey: 'row.keepEntry.desc',
      checked: settings.keepEntry.enabled,
      onToggle: (next) => toggleFeature('keepEntry', next),
    }),
    h(FeatureRow, {
      key: 'keepStatus', t, titleKey: 'row.keepStatus.title', descKey: 'row.keepStatus.desc',
      checked: settings.keepStatus.enabled,
      onToggle: (next) => toggleFeature('keepStatus', next),
    }),
    h(ValueRow, {
      key: 'bubbleTransparency', t, titleKey: 'row.bubbleTransparency.title', descKey: 'row.bubbleTransparency.desc',
    }, h('div', { className: 'jj-transparency-control' },
      h('input', {
        type: 'range',
        className: 'jj-transparency-slider',
        min: 0,
        max: 100,
        step: 1,
        value: settings.bubbleTransparency.value,
        'aria-label': t('row.bubbleTransparency.title'),
        'aria-valuetext': `${settings.bubbleTransparency.value}%`,
        onChange: (event) => store.setValue('bubbleTransparency', Number(event.target.value)),
      }),
      h('span', { className: 'jj-transparency-value' }, `${settings.bubbleTransparency.value}%`))),
    h(ValueRow, {
      key: 'position', t, titleKey: 'row.position.title', descKey: 'row.position.desc',
    }, h('div', { className: 'jj-position-control' },
      h('div', { className: 'jj-position-grid', role: 'radiogroup', 'aria-label': t('aria.position') },
        POSITION_IDS.map((id) => h(OptionButton, {
          key: id,
          active: settings.position.value === id,
          onClick: () => store.setPosition(id),
        }, t(`pos.${id}`)))),
      settings.position.value === 'free'
        ? h('div', { className: 'jj-position-hint', role: 'note' }, t('row.position.freeHint'))
        : null)),
    h(ValueRow, {
      key: 'petSize', t, titleKey: 'row.petSize.title', descKey: 'row.petSize.desc',
    }, h('div', { className: 'jj-petsize-grid', role: 'radiogroup', 'aria-label': t('aria.petSize') },
      PET_SIZE_IDS.map((id) => h(OptionButton, {
        key: id,
        active: settings.petSize.value === id,
        onClick: () => store.setValue('petSize', id),
      }, t(`petSize.${id}`))))),
  ];

  const handdrawnRows = [];
  if (artMode === 'handdrawn') {
    handdrawnRows.push(
      h(ValueRow, {
        key: 'expression', t, titleKey: 'row.expression.title', descKey: 'row.expression.desc',
      }, h('div', { className: 'jj-expression-grid', role: 'radiogroup', 'aria-label': t('aria.expression') },
        BASE_EXPRESSION_IDS.map((id) => h(OptionButton, {
          key: id,
          active: settings.expression.mode !== 'random' && settings.expression.value === id,
          onClick: () => store.setValue('expression', id),
        }, t(`expr.${id}`))),
        h(OptionButton, {
          key: 'random',
          active: settings.expression.mode === 'random',
          onClick: () => store.setChoiceMode('expression', 'random'),
        }, t('common.random')))),
      h(FeatureRow, {
        key: 'outfit', t, titleKey: 'row.outfit.title', descKey: 'row.outfit.desc',
        checked: settings.outfit.enabled,
        onToggle: (next) => toggleFeature('outfit', next),
      }),
    );
    if (settings.outfit.enabled) {
      handdrawnRows.push(
        h(ValueRow, {
          key: 'outfitColor', t, titleKey: 'row.outfitColor.title', descKey: 'row.outfitColor.desc',
        }, h('div', { className: 'jj-color-grid', role: 'radiogroup', 'aria-label': t('aria.color') },
          PALETTE_DEFS.map((paletteDef) => {
            return h('button', {
              key: paletteDef.id,
              type: 'button',
              role: 'radio',
              className: `jj-color-btn${colorInfo.value === paletteDef.id ? ' is-active' : ''}`,
              'aria-checked': colorInfo.value === paletteDef.id ? 'true' : 'false',
              onClick: () => store.setValue('outfit.color', paletteDef.id),
            },
            h('span', { className: 'jj-swatch', style: { background: paletteDef.dress }, 'aria-hidden': true }),
            h('span', null, t(`color.${paletteDef.id}`)));
          }))),
        h(ValueRow, {
          key: 'outfitLogo', t, titleKey: 'row.outfitLogo.title', descKey: 'row.outfitLogo.desc',
        }, h('div', { className: 'jj-logo-grid', role: 'radiogroup', 'aria-label': t('aria.logo') },
          LOGO_IDS.map((id) => {
            return h('button', {
              key: id,
              type: 'button',
              role: 'radio',
              className: `jj-logo-btn${logoInfo.value === id ? ' is-active' : ''}`,
              'aria-checked': logoInfo.value === id ? 'true' : 'false',
              onClick: () => store.setValue('outfit.logo', id),
            },
            h(LogoGlyph, { logo: id, size: 18, ink: 'currentColor', accent: 'var(--dsw-alias-brand-primary, #3d6df2)' }),
            h('span', null, t(`logo.${id}`)));
          }))),
      );
    }
  }

  return h('div', { className: 'jj-settings' },
    h('header', { className: 'jj-hero' },
      h('div', { className: 'jj-hero-art', 'aria-hidden': true },
        h(PetPortrait, {
          artMode,
          expression: settings.expression.value,
          blink: false,
          palette,
          logo,
        })),
      h('div', { className: 'jj-hero-copy' },
        h('h2', { className: 'jj-settings-title' }, t('nav')),
        h('p', { className: 'jj-hero-desc' }, t('hero.desc')),
        h('div', { className: 'jj-hero-mode' },
          h('span', null, t('settings.currentStatus')),
          h('strong', null, t(`userStatus.${status}`))))),

    h('section', { className: 'jj-section' },
      h('h3', { className: 'jj-section-title' }, t('section.appearance')),
      h('div', { className: 'jj-card' }, artRows),
      artMode !== 'handdrawn'
        ? h('div', { className: 'jj-art-inline-note' }, t('row.art.basicNote'))
        : null,
      handdrawnRows.length > 0 ? h('div', { className: 'jj-card' }, handdrawnRows) : null),

    h('section', { className: 'jj-section' },
      h('h3', { className: 'jj-section-title' }, t('section.interaction')),
      h('div', { className: 'jj-rotate-note' }, t('group.rotateHint')),
      h('div', { className: 'jj-card' }, interactionRows)),

    h('section', { className: 'jj-section' },
      h('h3', { className: 'jj-section-title' }, t('section.status')),
      h('div', { className: 'jj-rotate-note' }, t('group.statusHint')),
      h('div', { className: 'jj-card' },
        h('div', { className: 'jj-status-buttons', role: 'radiogroup', 'aria-label': t('aria.status') },
          USER_STATUS_IDS.map((value) => {
            return h('button', {
              key: value,
              type: 'button',
              role: 'radio',
              className: `jj-option jj-status-btn${status === value ? ' is-active' : ''}`,
              'aria-checked': status === value ? 'true' : 'false',
              title: t('aria.status'),
              onClick: () => handleStatusClick(value),
            }, t(`userStatus.${value}`));
          }),
        ),
      ),
    ),

    h('section', { className: 'jj-section' },
      h('h3', { className: 'jj-section-title' }, t('section.display')),
      h('div', { className: 'jj-card' }, displayRows)),

    h('section', { className: 'jj-section' },
      h('h3', { className: 'jj-section-title' }, t('section.fx')),
      h('div', { className: 'jj-rotate-note' }, t('group.rotateHint')),
      h('div', { className: 'jj-card' }, fxRows)),

    h('section', { className: 'jj-section' },
      h('h3', { className: 'jj-section-title' }, t('section.extras')),
      h('div', { className: 'jj-rotate-note' }, t('group.rotateHint')),
      h('div', { className: 'jj-card' }, extraRows)),

    h('footer', { className: 'jj-settings-footer' },
      h('div', { className: 'jj-footer-actions' },
        h('button', {
          type: 'button',
          className: `jj-reset-btn${resetArmed ? ' is-armed' : ''}`,
          onClick: handleReset,
        }, resetArmed ? t('settings.resetArmed') : t('settings.reset')),
        resetDone
          ? h('span', { className: 'jj-reset-done', role: 'status' }, t('settings.resetDone'))
          : h('span', { className: 'jj-footer-saved' }, t('settings.autoSave'))),
      h('div', { className: 'jj-footer-notes' },
        h('span', { className: 'jj-footer-kicker' }, t('settings.footerKicker')),
        h('span', null, t('settings.savedNote')),
        h('span', null, t('settings.footerNote')))));
}
