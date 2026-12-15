# Narah Studio Engine — Local MCP Server (`tools/studio-mcp/`)

Connect Claude Code, Cursor, Codex, or Gemini CLI directly to your live Narah Studio Engine viewport (`http://localhost:3000`) and local asset/GI/validation toolchain.

## Quick Start

1. Start the dev server (port 3000) and open the viewport in your browser:
   ```bash
   npm run dev
   ```
2. Launch the MCP server directly or let your IDE/CLI spawn it from `.mcp.json`:
   ```bash
   npm run mcp
   ```

## Plug-in Config (Claude Code / Cursor / Codex / Gemini CLI)

```json
{
  "mcpServers": {
    "narah-studio": {
      "command": "npx",
      "args": ["tsx", "tools/studio-mcp/server.ts"],
      "env": {
        "NARAH_STUDIO_WS_URL": "ws://127.0.0.1:3000/__studio/ws?role=mcp"
      }
    }
  }
}
```

## Tool Families (38 Tools)
- **Project & Asset:** `studio_get_project`, `studio_list_assets`, `studio_inspect_asset`, `studio_unwrap_uv2`, `studio_bake_ntc`
- **Scene & ECS:** `studio_get_scene_graph`, `studio_get_entity`, `studio_create_entity`, `studio_delete_entity`, `studio_patch_component`, `studio_instantiate_prefab`, `studio_snap_to_surface`, `studio_save_scene`
- **Cinema & NLE Timeline:** `studio_list_shots`, `studio_upsert_shot`, `studio_set_camera`, `studio_seek_time`, `studio_set_playback`, `studio_set_grade`, `studio_save_timeline`
- **Lighting & GI:** `studio_bake_cpp_gi`, `studio_set_debug_view`, `studio_toggle_neural_pbr`
- **Physics & Neural Sim:** `studio_get_physical_set_status`, `studio_inject_fluid_impulse`, `studio_configure_nedo`, `studio_set_lookdev_mode`
- **Spatial Query & Vision:** `studio_query_raycast`, `studio_query_ground_height`, `studio_query_bounds`, `studio_capture_shot`, `studio_capture_contact_sheet`
- **Validation & Self-Test:** `studio_validate_project`, `studio_run_self_test`, `studio_get_console_errors`, `studio_get_perf_stats`
- **Docs & Discovery:** `studio_get_engine_docs`, `studio_list_rules`
