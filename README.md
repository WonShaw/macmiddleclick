# MacMiddleClick

[English](README.md) | [简体中文](README.zh-CN.md)

A menu bar utility built only on public macOS APIs: hold `Fn` and click the left button to turn the input into a standard middle click (button 2).

Supported inputs:

- MacBook built-in trackpad press
- Trackpad "Tap to click"
- Magic Trackpad
- Regular mouse left button
- Hold and drag, converted to a middle-button drag

## Build and run

1. Open `MacMiddleClick.xcodeproj` in Xcode.
2. Select the `MacMiddleClick-Debug` scheme and run it.
3. Before permission is granted, the app first explains what it needs. Click "OK, grant access", then in the macOS prompt open "System Settings → Privacy & Security → Accessibility" and allow MacMiddleClick.
4. Go back to any app and click or drag while holding `Fn`.

The app lives in the menu bar only and shows no Dock icon. Requesting permission, enabling, and disabling are merged into a single dynamic menu item:

- Not authorized: `Fn + Left Click → Middle Click: Click to Enable`
- Enabled: `Fn + Left Click → Middle Click: Enabled`
- Disabled: `Fn + Left Click → Middle Click: Disabled`

The disabled state is not persisted. Restarting the app, or requesting permission again from the menu, re-enables the mapping by default.

The launch-at-login item in the menu shows either "Start at Login: Enabled" or "Start at Login: Disabled", and clicking it toggles the setting. It uses the public macOS login item API, is enabled by default on first run, and tries to register itself then. Once enabled, MacMiddleClick starts automatically after boot when the desktop appears. If the system requires user approval, the menu additionally shows "Allow Start at Login in System Settings…", which opens "System Settings → General → Login Items". After the user disables it explicitly, the app remembers that choice, stops trying to register, and hides the approval entry until the user enables it again. This setting is independent of the temporary enabled/disabled state of the middle-click mapping.

## Usage notes and known limitations

- Some Mac keyboards label `Fn` as `🌐`. If releasing the key switches your input source or opens the emoji panel, go to "System Settings → Keyboard" and set "Press fn key to" or "Press 🌐 key to" to "Do Nothing". The exact name of this setting varies by keyboard model and macOS version. Apple also documents the configurable behavior of this key in the [keyboard settings guide](https://support.apple.com/guide/mac-help/kbdm162/mac).
- MacMiddleClick rewrites the mouse events delivered to the target app; it does not change the global button state of the physical device. During conversion, `NSEvent.pressedMouseButtons` or `CGEventSource` may still report the left button as pressed while the target app receives middle-button events. Nearly all apps are unaffected, but games, drawing tools, or CAD software that actively query the global button state may behave differently.

## Tests

Select the `MacMiddleClick-Debug` scheme in Xcode and press `⌘U`, or run:

```sh
xcodebuild \
  -project MacMiddleClick.xcodeproj \
  -scheme MacMiddleClick-Debug \
  -destination 'platform=macOS,arch=arm64' \
  test
```

Unit tests cover the Fn click state machine, the full middle-button drag sequence, event field rewriting, modifier handling, recovery after the system resets the event tap, and login item registration, unregistration, pending approval, and error paths. The tests use a mock login item service and do not modify the Mac running them. Creating a real global event tap still requires accessibility permission granted to the running app, so it is not exercised in the unprivileged unit test process.

## Implementation

- `CGEventTap` observes left button down, drag, and up events.
- Checks the public `CGEventFlags.maskSecondaryFn` flag.
- Rewrites events into `otherMouseDown`, `otherMouseDragged`, and `otherMouseUp` with button number 2.
- Uses `AXIsProcessTrusted` to request the accessibility permission needed for event rewriting.
- Checks accessibility permission and restores event monitoring at app launch, when the user opens the menu, on frontmost app changes, and when the system disables the event tap; no timer-based polling.
- Checks the enabled state of the event tap and the validity of its Mach port, and cleans up the stale monitor through a callback to trigger an automatic rebuild when the port becomes invalid.
- Prevents multiple MacMiddleClick instances from running at once, so input is not processed twice by duplicate event taps.
- Uses `SMAppService.mainApp` to register or unregister the app's login item.

No use of `MultitouchSupport.framework` or any other private API.
