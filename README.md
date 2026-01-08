# YT Music Custom Lyrics (v1.0)

A minimal Chrome extension to store custom lyrics locally per YouTube Music song.

## Core Principles
- Visibility is CSS-only (`.hidden`)
- State controls content, not visibility
- One render path
- Stable hashed song identity:
  videoId + normalized title + normalized artist
- No observers, no animations, no resize CSS
- No data leaves the device

## Controls
- Toggle lyrics box: Ctrl + I
- Drag: header only
- Resize: bottom-right handle only

## Storage
- chrome.storage.local
- Key format: lyr_<hash>

## Status
v1.0 — stable, intentional, no feature creep
