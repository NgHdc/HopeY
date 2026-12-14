# REPOMAP

src/core/board.js: START_MONEY, SALARY, JAIL, GO_JAIL, BAIL, CUR, rentTable, P, ST, buyable, groupOf, unmortCost
src/core/bots.js: BOT_STYLES, botSeats, botAct, CLAIM_SKILL, CLAIM_STYLE, botRng, playBotGame, titleOf, xlTitles
src/core/customs.js: CUSTOM_EVENTS, CUSTOM_CONDS, CUSTOMS_PER_GAME, CUSTOMS, customOf, pickCustoms, condHolds, initialOf
src/core/maps/classic.js: CLASSIC
src/core/maps/index.js: MAPS, MAP_IDS, DEFAULT_MAP, mapOf
src/core/maps/vietnam.js: TH, TH_FIRST, VIETNAM
src/core/rules.js: RENO_MULT, CHOICE_PHASES, CLAIM_PHASES, XL_ROUNDS, XL_TUNE, FEST_KINDS, FEST_TIMEOUT, MARKET_PRIZE, HOST_SEAT, createGame, prestige, viewFor, newStats, netWorth, ownedOfType, ownsGroup, rentFor, canManage, choiceTiles, betRange, gambleTarget, addLog, setOnline, applyAction, buildingValue, festBounds, festDefault
src/core/version.js: APP_VERSION, PROTOCOL_VERSION, SCHEMA_VERSION, migrate
src/main.js: —
src/net/ice.js: TURN_API, iceServers
src/net/peer.js: PEER_PREFIX, BLOCKED, peerAvailable, makeRoomCode, openHost, joinHost
src/net/voice.js: createVoice
src/render/board3d.js: detectWebGL, createBoard3D
src/render/customs.js: escapeHtml, customBannerHtml, notebookHtml, claimDialogHtml, claimResultHtml, fundHtml, updateFund, charterHtml
src/render/ground.js: GROUND_KINDS, groundKind, loadGroundAssets, drawGround, installGround
src/render/juice.js: mountJuice
src/render/objects.js: loadObjects, objectHtml, fogHtml
src/render/sprite.js: loadAvatars, spriteHtml, portraitHtml, setAnim
src/render/stack.js: frameFor, validateManifest, stackLayout, loadStacks, listStacks, bake, drawStack, mountTurntable
src/render/three/characters.js: buildInkCharacters
src/render/three/dragonBridge.js: buildInkDragonBridge
src/render/three/glbLoader.js: loadCelGLB
src/render/three/houses.js: buildInkHousesLayer
src/render/three/ink.js: PALETTE_INK, inkTileColor, setInkShadowColor, createCelMaterial, mergeGroupToCelMesh, createInkPipeline
src/render/three/landmarks.js: buildLandmarks
src/render/three/layout.js: TILE_COUNT, BOARD_HALF, TILE_SIZE, LOT_SIZE, tilePosition, lotPosition, TILE_POSITIONS, LOT_POSITIONS
src/render/three/lots.js: buildLots
src/render/three/projection.js: tileScreen, pickTile
src/render/three/props.js: buildInkStreetProps
src/render/three/river.js: riverCenterX, buildRiver
src/render/three/scenicLayout.js: ROAD_Z, ROAD_WIDTH, LOT_Z, LOT_SIZE, LOT_DEPTH, riverCenterX, riverHalfWidth, EDGE_TILES, TILE_XS, BRIDGE_X, BRIDGE_SPAN, tilePos, lotPos, terrainHeight, BOARD_MIN_X, BOARD_MAX_X, BOARD_MIN_Z, BOARD_MAX_Z, WATER_Y, DRAGON_Z
src/render/three/sky.js: buildInkSky
src/render/three/stackMesh.js: rgbToHsl, rgb255ToHex, hueDeltaDeg, loadVietnamPalette, mapRgbToPalette, loadStackManifest, buildStackPaperGeometry, loadStackPaperAsset, clearStackMeshCache
src/render/three/terrain.js: terrainHeight, buildTerrain
src/render/three/terrainInk.js: buildInkTerrain, buildInkRoadAndTiles, buildInkRiverAndRoadBridge, buildInkLotPads
src/render/three/tiles.js: buildTiles
src/render/three/trees.js: buildInkTrees
src/ui/festival.js: FEST_NAMES, BC_NAMES, setFestContent, festPanelHtml, festRevealHtml, xlTitlesHtml
src/ui/fx.js: diceSrc, createFx
src/ui/gfx.js: GFX_KEY, GFX_MODES, LOW_FPS, LOW_FPS_SECS, resolveGfx, gfxToggleLabel, createFpsGuard
src/ui/pieces.js: goSide, toBase, createPieces, clipTo, layoutSlots, fpsMeter
src/ui/view.js: setFestContent, claimBlock, esc, pad, PIECES, setAvatars, avatars, pieceColor, pieceName, pieceSvg, swClass, currentView, mapSeg, homeHtml, lobbyHtml, EMOTES, emoteSrc, chatLogHtml, chatToggleLabel, isFog, deedHtml, eventCardHtml, FEST_NAMES, gameHtml, endHtml, errorHtml, modalHtml, rulesHtml
scripts/changelog.mjs: readChangelog
scripts/repomap.py: py_symbols(path), js_symbols(path), iter_sources(root, scan_dirs), make_map(root, scan_dirs), main(); CLI: python scripts/repomap.py --help
scripts/versions-page.mjs: —
tools/art/build_stacks.py: options(meta, override), load_volume(path, meta, override), compose(parts), check_sheet(vol, path, squash, spacing), bake_sheet(vol, path, squash, spacing), build_one(source, out_dir, check_dir, bake16), build_all(src_dir, out_dir, check_dir, manifest, only, bake16), main()
tools/art/capture_u14.mjs: —
tools/art/capture_u17b.mjs: —
tools/art/capture_u17c.mjs: —
tools/art/glb_to_sprite.py: quat_to_mat4(q), trs_matrix(t, r, s), slerp(q0, q1, alpha), rot_y_mat3(deg), rot_x_mat3(deg), GLBModel, quantize_to_palette(rgb_arr, alpha_mask, palette_rgb), add_pixel_outline(rgba, ink_rgba), rasterize_frame(tris, tri_cols, bounds_center, scale_px, out_size, supersample, yaw_deg, pitch_deg, bottom_margin), downsample_crisp(color_buf, mask, out_size), match_clip(anim_names, row_key, overrides), convert_glb_to_sheet(glb_path, out_path, palette_name, frame_size, supersample, pitch_deg, overrides, raw_preview_path), main()
tools/art/make_chibi_glb.py: euler_xyz_to_quat(rx_deg, ry_deg, rz_deg), MeshBuilder, build_co_hai_mesh(), make_animations(), write_glb(path, mb, rigged), main()
tools/art/style_check.mjs: —
tools/art/style_check_core.mjs: HUE_GREY_THRESHOLD, hsl, hueDistance, oklch, resolvePalettePath, paletteColors, evaluateStyle
tools/art/test_build_stacks.py: digest(path)
tools/balance.mjs: —
tools/customs-freq.mjs: —
tools/serve.py: Server
