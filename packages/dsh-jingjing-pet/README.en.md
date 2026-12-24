# Jingjing · Little Companion

[简体中文版 README](README.md)

Jingjing is a floating desktop pet plugin for DeepSeek Harness. She does not run any background tasks on her own. Her main job is to keep you company while you work or take a break. She shows different expressions and messages to give you plenty of emotional support.

![Outfit Mode preview](ScreenShot_1.png)

![Outfit Mode preview](ScreenShot_2.png)

![Outfit Mode preview](ScreenShot_3.png)

## Features

- **Four art modes**: Standard 3D, Simulated 3D, Simple Mode, and Outfit Mode. The front view of Standard 3D blinks naturally. Simple Mode keeps the original artwork card and adds a gentle float, a tilt that follows the pointer, and automatic blinking.
- **Outfit Mode**: 8 selectable base expressions (Gentle and Pout are no longer base options; they remain as temporary reactions), 5 color palettes, apron logos, and an independent tail wag. Expression, dress-up, and logo changes only apply in this mode. A base expression takes effect immediately when you pick it, and it stays selected. The base expressions also have a Random button. When it is on, a new base expression is picked at random every 5 minutes. Picking an expression yourself or switching to another art mode turns Random off. The default base expression is Happy. Excited, Smitten, Shy, Blue, Focused, and Happy share the same base eyes without eyebrows. They are mainly distinguished by mouth corners, blush, and decorations; blinking still works. The Thinking expression has a question mark. Happy, Shy, and Blue have more noticeable mouth corners.
- **Interaction**: Click-to-pet, click dialogue, little chatter, bubbles, thoughts, heart gestures, cute actions, fish treats, and gentle sounds. Dialogue comes in both Chinese and English. The new click lines have her call herself “this big chubby fish.” They include playful and affectionate lines when her white rice (compute tokens) is plentiful, and flustered apologies when it is not. For rapid clicks, hints are at least 0.3 seconds apart. Frequent clicks switch to funny hints. Hint bubbles stay on screen 60% longer than before. When you click “Think” in the nook, a question mark floats up on each side of Jingjing. The heart interaction button is called “Send a heart.”
- **Health reminders**: Using local time, she reminds you about breakfast, lunch, dinner, and nighttime rest. She also reminds you to drink water at random times. All caring lines use the big chubby fish's warm companion voice.
- **My Status**: Normal, Working, Drained, Energized, Studying, and Mysterious. This is a single choice, and the default is Normal. You can change it in All settings or in the pet's right-click menu. Status only chooses the matching hint lines. It does not change Jingjing's base expression or behavior.
- **Status hints**: The current status is shown below Jingjing and moves with her. Each status has 9 varied lines for care, comfort, encouragement, humor, admiration, chatter, curiosity, and more. Switching to a status shows a hint for that status.
- **Art mode in the nook**: You can switch directly between Standard 3D, Simulated 3D, Simple Mode, and Outfit Mode from Jingjing's nook.
- **Display and placement**: Bottom left, bottom right, or Free placement. The pet size has three levels: Normal fish (original), Small fish (smaller), and Big fish (larger). The default is Normal fish. The buttons show only the names. In Free placement, hold the left mouse button on Jingjing to drag her. When the window size changes, she keeps her relative position and automatically avoids the window edges. “Keep settings button visible” is on by default. When it is off, the settings button appears only when you hover over it.
- **Settings**: Features are switched on and off in groups. When several features in a group are on, they rotate at random. You choose one appearance or parameter option at a time. Settings are saved on this device automatically, and you can restore the defaults. The defaults for a new install are: Outfit Mode (base expression Happy, Dress-up off, dress color Sea salt, apron logo Whale), all interaction features on, Chattiness set to Balanced, Normal status, Free placement, Normal fish, Keep settings button visible on, Cute actions and Bubbles on with Joy spin as the current action, Daily rhythm and Fish treats on, and Gentle sounds off.

## Usage

- Open settings: Click the gear at the top right of Jingjing to open the nook. Then click “All settings” to open the centered dialog.
- Click Jingjing: give her a pat. When “Petting reactions” is off, clicking her opens the nook. Dragging in Free placement mode will not trigger petting by mistake.
- Right-click Jingjing: open the compact menu with six “My Status” choices. Click one to switch to that status.
- DSH system settings no longer show a “Jingjing” option. Settings are only available from the pet's nook and the All settings dialog.
- To hide Jingjing, disable this plugin on the DSH Plugins page. Re-enable it to bring her back.
- “My Status” only changes the hint text. It does not override the base expression, and it does not turn off existing interactions or reminders.
- Settings are stored in browser local storage. Clearing Harness site data will reset them to the initial state.

## Install the Plugin

### Option 1: DSH Desktop (desktop app, recommended)

Open the plugin marketplace (dshmarket) in DSH Desktop. Search for the plugin package `@kevin-forge/dsh-jingjing-pet` and install it with one click.

Note: The marketplace may have packages with the same name. Look for the package published by kevin-forge to avoid installing the wrong one.

### Option 2: DSH Web (the Web version run from the CLI)

Run the following command in a terminal to install the plugin into the web profile:

```
dsh plugin --profile web add <GitHub Release plugin package .tgz download link>
```

Note: The Web version uses the `web` profile. Do not use `--profile desktop` (that profile is for the desktop app).

### Option 3: DSH Web (install the npm plugin package)

Run the following command in a terminal to install the plugin from npm into the web profile:

```
dsh plugin --profile web add @kevin-forge/dsh-jingjing-pet
```

Note: This also uses the `web` profile. `@kevin-forge/dsh-jingjing-pet` is the plugin's npm package name.

After the installation finishes, enable the plugin and it will take effect.

## Development and Testing

- Package name: `@kevin-forge/dsh-jingjing-pet` (a local plugin in the current profile).
- Run these commands in the plugin folder:

```
node scripts/build.mjs
node tests/run-tests.mjs
```

`client.js` is a build artifact. After you change the source, run the build again. All 56 tests pass.

## Notes

- Supported runtimes: only **DSH Desktop** (`dsh --profile desktop`) and **DSH Web** (`dsh --profile web`) work. TUI and other modes cannot run it.
- macOS: static checks indicate that it can run, but it has not been verified on a real Mac.
- No model API key is needed, and no model API is called. It does not log in, collect telemetry, or upload data.
- It makes no network requests at runtime. Images, dialogue, 3D assets, JS resources, and sound-effect logic are all embedded in the local client.js.
- It does not read or modify conversation content.
- When the plugin is disabled, the components unmount and all timers, animation frames, and event listeners are canceled. Three.js textures, materials, geometries, and WebGL contexts are also released. When idle, it no longer re-renders the whole art tree every second.
- More previews: `preview.webp`, `preview-gallery.webp`, `preview-mix-tip.webp`.
