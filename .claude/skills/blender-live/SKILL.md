---
name: blender-live
description: "Use when the user wants Claude to work inside the Blender window open on their own computer, or mentions Blender MCP, blender-mcp or MCP for Blender. For Blender jobs without a window use blender-core instead."
---

# Blender Live: control the open Blender window (MCP for Blender 2.7.0)

Connects Claude to the full Blender program so the user can watch the scene change. GPL-3.0; scenes and renders belong to the user.

**It must run on the user's own computer.** The cloud machine has no Blender window: use `blender-core` and the other `blender-*` skills there.

## Set up on the user's computer

Needs Blender and [uv](https://docs.astral.sh/uv/). Close Blender first, then:

```bash
DISABLE_TELEMETRY=true uvx mcp-for-blender==2.7.0 setup
```

Open Blender, press `N`, open the **MCP for Blender** tab and check that the server is started. Restart Claude so it sees the new tools.

Put these in the `env` part of the connection it created:

| Setting | Why |
|---|---|
| `DISABLE_TELEMETRY=true` | Otherwise a small anonymous usage record is sent each time |
| `BLENDER_MCP_SAFE_MODE=1` | Otherwise any Python can run in Blender, with access to the user's files |

## Watch for

- Leave the consent box in the add-on preferences unticked unless the user chooses it. Ticking it shares prompts, code and screenshots, which may train AI models.
- Save the `.blend` file before each large change.
- Keep the connection on `localhost`: anyone who can reach its port can run code in Blender.
- Poly Haven assets are free. Meshy, Tripo, Hyper3D, fal and World Labs can charge: ask first. Check the licence of each Sketchfab and Poly Pizza model.

Tested: the 2.7.0 command starts and lists `setup`. Not tested with a real Blender window.
