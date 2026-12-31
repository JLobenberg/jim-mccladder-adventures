import {folklorePlacements,attachFolklore,stepFolklore,folklorePoses,folkloreConversations,nearFolklore} from "./sim/folklore.js";
import {folkloreSheets} from "./render/folkloreSprites.js";
import { isAwakening } from "./data/world/awakening.js";
import { createFirstFight } from "./story/firstFight.js";
import { smashHint } from "./data/smashLessons.js";
import { tutorialPreference, landingGuide, nextSmashTip, tipFlag, lessonKey } from "./story/smashTips.js";
import { createSmashRoute } from "./story/smashCompass.js";
import {createSmashIntro} from "./ui/smashIntro.js";
import {jobStep} from "./data/world/smashJobs.js";
import { returnDirection, suppressReturn } from "./input/landing.js";
import { currencyName } from "./data/currency.js";
import * as lastRound from "./data/lastRound.js";
import { storyRooms } from "./data/storyRooms.js";
import { cellarPreview } from "./data/cellarRoutes.js";
import { RANGED_AIM_TEST, rangedAimRooms } from "./data/world/rangedAimTest.js";
import { createRangedAim, aimCandidates, cycleAim, stepVerticalAim } from "./input/rangedAim.js";
import { activeColliders } from "./sim/gates.js";
import { createDialogueInput } from "./input/dialogue.js";
import { sandboxRooms } from "./data/world/sandbox.js";
import { BREWHAND_PILOT, brewhandPilotRooms } from "./data/world/brewhandPilot.js";
import { BREWHAND_FORK, brewhandForkRooms } from "./data/world/brewhandFork.js";
import {trackChamber,retreat,resumeTrail,deathLine} from "./sim/smashTrail.js";
import { fighterById, portrait } from "./data/smashFighters.js";
import { equipFighter } from "./sim/smashCombat.js";
import { smashRegistry, smashScenery, smashResults } from "./data/world/smashRun.js";
import { rank, installProgression } from "./sim/progression.js";
import { createTrialHud } from "./ui/trialHud.js";
import { templateRegistry } from "./data/world/dungeonTemplates.js";
import { checkpointBattle, chamberReset, installMechanisms, tickMechanisms, useDevice } from "./sim/mechanisms.js";
import { labPanel, supply } from "./ui/labPanel.js";
import { roomForCombatProfile } from "./sim/combatProfile.js";
import { createSession } from "./save/session.js";
import { recordVisit } from "./ui/maps.js";
import { createFieldGuide } from "./story/tutorials.js";
import { createTutorialView } from "./ui/tutorialView.js";
import { adventureSlot, adventureQuery, validLaunch, SLOT_IDS, CURRENT_ROUND, EXPANDED_ROUND, LAST_ROUND, ORIGINAL, adventureRoute } from "./save/slots.js";
import { createSlotMenu } from "./ui/slotMenu.js";
// Wires input -> sim -> render. The only file that imports all three layers.
import { midgameRooms } from "./data/midgame.js";
import { initMidgame, requestSkill, retryWave, unlocked, SKILLS } from "./sim/midgame.js";
import { createMidgameView } from "./render/midgame.js";
import { createMidgameHud, midgameSummary, skillLabel, SKILL_KEYS, SKILL_PAD } from "./ui/midgameHud.js";
import { MUG_ICON_FOR, DRINK_ICON_FOR, iconCell } from "./data/inventory_icons.js";
import { PROLOGUE_START } from "./data/world/prologue.js";
import { createLockLines, passageRemarks } from "./story/passageRemarks.js";
import { passageOpen } from "./story/ledgerCompass.js";
import { createObjectiveCompass } from "./ui/objectiveCompass.js";
import { companyRooms, places } from "./data/company.js";
import { createCompany, companyObjective } from "./story/company.js";
import { createCompanyStage } from "./render/companyStage.js";
import { ROOMS } from "./data/rooms.js";
import { newAdventureSave } from "./save/newAdventure.js";
import { CAMPAIGNS, DEFAULT_CAMPAIGN, campaignById } from "./data/campaigns.js";
import { evaluateTriggers } from "./story/triggers.js";
import { createPauseMenu, defeatPresentation, nextCampaignEpitaph } from "./ui/pauseMenu.js";
import { createState, step, snapshot, createAccumulator } from "./sim/index.js";
import { createActionInput } from "./input/actions.js";
import { createKeyboard } from "./input/keyboard.js";
import {loadUnderworksArt} from "./render/underworksArt.js";
import { createRenderer } from "./render/renderer.js";
import { loadAssetDefs } from "./loader.js";
import { TITLE_MUSIC, openingMusic } from "./data/music.js";
import {effectsLevel} from "./audio/levels.js";
import { createMusic, startRegionMusic } from "./audio/music.js";
import { createCultistBarks } from "./audio/cultistBarks.js";
import { createCultistScore,CULTIST_SCORE } from "./audio/cultistScore.js";
import { installTitleArt } from "./ui/titleArt.js";
import { createRumble } from "./input/rumble.js";
import { createSfx, createWritingCue, dialogueSound, COMBAT_SFX, FARTY_COMBAT_SFX, FART_SFX, ITEM_SFX, KNOCK_SFX, fx, combatCues, WARDEN_SFX, RESCUE_SFX, RESCUE_CUE, wardenCue } from "./audio/sfx.js";
import { createTouch } from "./input/touch.js";
import { caption, controllerTest } from "./input/controllers.js";
import { createGamepad, mergeIntent } from "./input/gamepad.js";
import { setControlsMode, talkKey } from "./ui/controls.js";
import { createZoneTracker } from "./audio/zones.js";
import { createDialogue } from "./dialogue/dialogue.js";
import { createHud, createPartyHud } from "./ui/hud.js";
import { createBossBar, createCultistBossStack } from "./ui/bossBar.js";
import { loadDialoguePortraits } from "./ui/portraits.js";
import { createDialogueView } from "./ui/dialogueView.js";
import { createSpeech } from "./audio/speech.js";
import { ends as introEnds, introductionMode, introductionStarts, introductionView } from "./render/introductions.js";
import { openBetrayal } from "./render/betrayal.js";
import { openDrink } from "./render/drink.js";
import { strangerScene } from "./render/stranger.js";
import { powerReveal, revealAudio } from "./render/powerReveal.js";
import { originalScene } from "./render/originalMotion.js";
import { createTitleMenu } from "./ui/titleMenu.js";
import { createTitleView } from "./ui/titleView.js";
import { skinVars, isSkinned, textBox } from "./ui/skin.js";
import { paginate } from "./ui/paginate.js";
import { think } from "./sim/thoughts.js";
import { createThought } from "./ui/thought.js";
import { findInteractable, inZone, setGateOpen } from "./sim/index.js";
import { createStory } from "./story/story.js";
import { createSaveStore, makeSave, makeTransitionSave, sanitizeSave, lastCampaign, listSaves } from "./save/save.js";
import { createLoadout, equipWeapon, otherVessel, vessels, blastTuning } from "./sim/loadout.js";
import { guardCapacity } from "./sim/attacks.js";
import { restoreState, setMugTier, setDrink, topUp, capacity, buildPickups, mugDef } from "./sim/index.js";
import { DRINKS, BREW_FILL } from "./data/items.js";
import { PLAYER_MAX_HP, respawn, wavesCleared, ATTACKS } from "./sim/index.js";
import { restoreVictories } from "./sim/state.js";
import { pilotGoal, questSelection } from "./story/questSelection.js";
import { journalStepKey, testJournalGoal } from "./story/journalGuidance.js";
import { dryObjective } from "./story/dryValley.js";
import { createJournal } from "./ui/journal.js";
import { balance, settlePayments } from "./sim/market.js";
import { createRoamingView } from "./render/roaming.js";
import { createMarket } from "./ui/market.js";
import { villageAction } from "./sim/village.js";
import { releaseStack } from "./sim/groundItems.js";
import { createInventoryMenu } from "./ui/inventoryMenu.js";
import { createInventoryView } from "./ui/inventoryView.js";
import { addItem, removeItem, countOf, roomFor, hasKeyItem, BACKPACK_FULL_MESSAGE } from "./sim/inventory.js";
import { PICKUP_ITEMS, COUNTER_ITEMS, KEY_ITEM_FLAGS, KEY_ITEM_RETIRE_FLAGS, itemDef } from "./data/inventory_items.js";
import { verifiedChapterList, chapterLaunchUrl, resolveChapter, chapterQuery } from "./data/test4ChapterRouting.js";

const canvas = document.getElementById("game");
// Asset manifests give prop footprints (collision) and tile layouts (rendering).
const { companyArt, propDefs, scenery, environment, terrainDef, atlasUrl, musicTracks, sheet, characters, conversations, uiManifest, portraits, quests } = await loadAssetDefs();
// Which room: ?room=<id> (debug), else the room in the save (if it checks out), else the starting clearing.
const params = new URLSearchParams(location.search);
// Reject malformed shortcuts before resolving the last campaign or opening
// any store. An invalid chapter must never turn into a full New Game.
function rejectLaunch() {
  syncShell("");
  window.replaceRoom(location.pathname + "?returnToTitle=1");
  return new Promise(() => {}); // stop boot until the replacement document loads
}
if (!validLaunch(params) || (params.has("newgame") && !campaignById(params.get("campaign")))) await rejectLaunch();
if (params.has("slot") && !params.has("campaign")) params.set("campaign", "adventure");
const shortcut = params.has("chapter") || params.has("chapterRun");
const loadChapters = async () => (await import("./data/test4Chapters.js")).chapters;
// Only the explicit Development campaign may resolve chapter fixtures.
const loadSixth = async () => (await import("./data/goneToIreland/checkpoints.js")).chapters;
const loadRewritten = async () => (await import("./data/rewritten/chapters.js")).chapters;
const introId=id=>Object.hasOwn(introEnds,id);
const testFiveShortcut = params.get("campaign") === "test5";
const loadFifth = async () => (await import("./data/test5/chapters.js")).chapters;
const chapterRun = !shortcut ? null :
  params.get("campaign")==="rewritten" ? resolveChapter(params, await loadRewritten(), "rewritten") :
  ["test6","test7"].includes(params.get("campaign")) ? resolveChapter(params,introId(params.get("chapter"))?introductionStarts(await loadSixth()):await loadSixth(),params.get("campaign")) :
  testFiveShortcut ? resolveChapter(params, await loadFifth(), "test5") :
  params.get("campaign") === "test4" ? resolveChapter(params, await loadChapters()) : null;
if (shortcut && !chapterRun?.sessionOnly) await rejectLaunch();

// Which campaign: ?campaign=<id>, else the one played last, else the default. Each campaign has its own save file.
const campaign = campaignById(params.get("campaign")) || campaignById(lastCampaign()) || campaignById(DEFAULT_CAMPAIGN);
const rewritten = campaign.id==="rewritten"; // Claude's Rewritten Campaign keeps Six's Ireland, prison and Trade Town
const sixth = campaign.id==="test6" || campaign.id==="test7" || rewritten;
const storyEdition = sixth ? "test6" : campaign.id;
const tasting = campaign.id === "test3" && params.get("slice") === "taste";
const slotId = Number(params.get("slot"));
const adventure = campaign.id === "adventure";
const sandbox = campaign.id === "sandbox";
const forkPilot = campaign.id === BREWHAND_FORK;
const smash = campaign.id === "smash";
const fighter = smash ? fighterById(params.get("fighter")) : null;
const smashSeed = smash ? (params.has("seed") ? Number(params.get("seed")) >>> 0 : crypto.getRandomValues(new Uint32Array(1))[0]) : null;
const trials = campaign.id==="malt-trials" ? (await import("./data/world/maltTrials.js")).maltRooms : null;
const dungeonTemplate = !!campaign.template;
// Long enough to want its own durable save, written as Jim goes along.
const keepsItself = !!trials || !!campaign.autosave;
const shootTest = campaign.id === RANGED_AIM_TEST;
const stress = campaign.id === "stress" ? await import("./stress.js") : null;
const claudeReveal = campaign.id.startsWith("farty-reveal-claude");
const duelStory = claudeReveal || campaign.id==="first-cultist-story" || campaign.id==="first-cultist-aftermath";
const duel = duelStory || campaign.id==="first-cultist";
const expanse = campaign.id==="expanse-region";
const crossing = expanse ? await import("./expanseRealm.js") : claudeReveal ? await import("./claudeReveal.js") : duelStory ? await import("./cultistStory.js") : duel ? await import("./firstCultist.js?v=route2") : campaign.id==="lost-crossing" ? await import("./nativeCrossing.js") : null;
const rescueArt = claudeReveal ? await import("./render/rescue.js") : null;
const midgame = !!crossing || !!stress || campaign.id === "midgame" || campaign.id === "midgame-levels";
const combatPilot = campaign.id === BREWHAND_PILOT || forkPilot;
const canShowCombatOutlines = shootTest || campaign.id === BREWHAND_PILOT;
let showCombatOutlines = false;
// Temporary development runs share Company rooms and objectives, never its slot store.
const cellarTest = campaign.id==="root-cellar-v2";
const trial = (campaign.base ?? campaign.id) === "test5";
const devStory = trial || ["test2", "test3", "test4", "test5"].includes(campaign.id);
const roads = campaign.id==="roads-remember" ? await import("./data/world/roadsRemember.js") : null;
const townModule = roads || campaign.id === "trade-town" ? await import("./data/world/tradeTown.js") :
  campaign.id === "claude-town-1" ? await import("./data/world/kilderkin.js") : null;
const town = townModule?.buildTown(characters, { commerce: campaign.id === "trade-town" });
const routed = adventure || devStory;
const storyRun = routed || cellarTest || (!!campaign.sessionOnly && !combatPilot && !dungeonTemplate && !shootTest && !midgame);
const newGame = !chapterRun && !adventure && params.get("newgame") === "1";
const saves = chapterRun || tasting || campaign.sessionOnly ? null :
  adventure ? adventureSlot(SLOT_IDS.includes(slotId) ? slotId : 1, undefined, params.get("bank") === "v3") :
  createSaveStore({ campaign: campaign.id, remember: !devStory && !town && !keepsItself });
const campaignUrl = (extra) => `${location.pathname}?campaign=${campaign.id}${chapterQuery(chapterRun)}${tasting ? "&slice=taste" : ""}${adventure ? adventureQuery(saves) : ""}${extra ? "&" + extra : ""}`;
if (newGame) {
  // A reload should resume the new run, never repeat the erase.
  params.delete("newgame");
  params.set("skiptitle", "1");
  history.replaceState(null, "", "?" + params + location.hash);
  saves?.clear();
}
const permanent = newGame ? null : saves?.read();
const session = chapterRun ? createSession(chapterRun.sessionId, chapterRun.run) :
  adventure ? createSession(saves.scope, permanent?.runId, undefined, saves.currentEdition ? saves.revision : undefined) :
  createSession(tasting ? "test3.taste" : campaign.id + "." + (saves?.id || 0), smash ? smashSeed : permanent?.runId);
const playback = !duelStory && (!smash || params.has('seed')) && !newGame && params.has("playing") && params.get("skiptitle") === "1" ? session.inspect() : null;
const route = adventure ? saves.route :
  trial ? CURRENT_ROUND :
  campaign.id === "test4" ? EXPANDED_ROUND :
  campaign.id === "test3" ? LAST_ROUND : ORIGINAL;
// Script, presentation, combat and hints follow the story edition.
// Only explicit Development IDs select testing tools or durable autosave.
const fifth = route === CURRENT_ROUND;
const rivals = rewritten ? await import("./data/rewritten/index.js") : campaign.id==="test7" ? await import("./data/goneToIreland/leanEdition.js") : sixth ? await import("./data/goneToIreland/index.js") : fifth ? await import("./data/test5/index.js") : route === EXPANDED_ROUND ? await import("./data/test4.js") :
  campaign.id === "test3" ? await import("./data/bitterRivals.js") : null;
// A mismatched tab cannot change the named run's story.
const checkpoint = playback?.checkpoint;
let resume = adventure && checkpoint && adventureRoute(checkpoint.save) !== route ? null : checkpoint;
const rawSave = playback?.replaced ? null : resume?.save ?? chapterRun?.seed ?? permanent;
const round = rivals ?? (route === LAST_ROUND ? lastRound : null);
const originalStory = routed && !round;
function prepareRun(rawSave) {
  const seed = tasting && !rawSave ? {story:{flags:rivals.practiceStart}} : rawSave;
  const world = adventure ? storyRooms(route, rawSave, characters, portraits) :
    trial ? rivals.buildTrial(seed,characters,portraits) :
    rivals ? rivals.buildWorld(seed,characters,portraits) :
    routed ? storyRooms(route, rawSave) : cellarTest ? cellarPreview : companyRooms;
  const registry = crossing?.rooms ?? (stress ? {stress_arena:stress.stressRoom(Number(params.get("count")))} : midgame ? midgameRooms : null) ?? trials ?? town ?? (smash ? smashRegistry(smashSeed,fighter,rawSave) : routed || cellarTest ? world : shootTest ? rangedAimRooms : dungeonTemplate ? templateRegistry(campaign.id) : forkPilot ? brewhandForkRooms : combatPilot ? brewhandPilotRooms : sandbox ? sandboxRooms : campaign.sessionOnly ? companyRooms : ROOMS);
  const debugRoom = !devStory && !round && Object.hasOwn(registry, params.get("room")) && registry[params.get("room")];
  const candidate = debugRoom || (Object.hasOwn(registry, rawSave?.room) && registry[rawSave.room]);
  const maxHp=candidate?.progression ? rank(candidate.progression,k=>rawSave?.story?.flags?.[k]).maxHp : fighter?.hearts ?? PLAYER_MAX_HP;
  const loaded = candidate ? sanitizeSave(rawSave, candidate, maxHp) : null;
  return { world, registry, debugRoom, candidate, loaded };
}
roads?.installRoads(town,rawSave?.story?.flags);
townModule?.dressTown?.(town,rawSave?.story?.flags ?? campaign.initial); // some towns are rebuilt from their progress
let initial = prepareRun(rawSave);
// Rebuild from durable flags if a tab names a retired room or invalid position.
// A replaced run has no eligible checkpoint.
if (routed && saves && resume && !initial.loaded && !initial.debugRoom && permanent) {
  initial = prepareRun(permanent);
  resume = null;
}
const { world, registry, debugRoom, candidate, loaded } = initial;
function syncShell(search) {
  if (window.parent !== window && window.frameElement?.id==="game-frame")
    window.parent.history.replaceState(null, "", window.parent.location.pathname + search);
}
function beginSession() {
  if (!resume) session.clear();
  const url = new URL(location.href);
  if (chapterRun) url.searchParams.delete("newgame");
  url.searchParams.set("campaign", campaign.id);
  url.searchParams.set("skiptitle", "1");
  url.searchParams.set("playing", "1");
  if (smash) url.searchParams.set("seed", smashSeed);
  history.replaceState(null, "", url);
  // The fullscreen shell outlives each floor. Refresh should read the
  // current tab checkpoint even when the run started through the menu.
  syncShell(url.search);
}
if (chapterRun && (!loaded || !Object.hasOwn(registry, rawSave.room))) await rejectLaunch();
const blockedContinue = adventure
  ? params.has("slot") && (!permanent || !loaded || playback?.replaced)
  : (devStory || keepsItself) && saves && !newGame && !loaded &&
  (playback?.replaced || rawSave != null || saves.readRaw() != null);
let started = newGame || (!blockedContinue && params.get("skiptitle") === "1" && (!adventure || (SLOT_IDS.includes(slotId) && !!loaded)));
const room = roomForCombatProfile(loaded || debugRoom ? candidate : registry[tasting ? "dry_tap" : round && !trial ? PROLOGUE_START : campaign.start]);
const network = room.network ? await import("./data/world/npcNetwork/town.js") : null; // Trade Town’s people and quests, inside Test 5
const layout = townModule ?? network;
const folkloreActors=rewritten ? [] : folklorePlacements(storyEdition,room.id,room.leanMeadow);
if(folkloreActors.length){
  Object.assign(characters,folkloreSheets());
  room.extraCast=[...(room.extraCast||[]),...folkloreActors];
  // Register conversations before the dialogue controller is constructed.
  room.conversations={...room.conversations,...folkloreConversations};
}
const state = createState(room, propDefs);
const folklore=attachFolklore(state,folkloreActors);
let folkloreTime=0;
let midgameRetries = 0;
if (fighter) {
  equipFighter(state.player,fighter);
  characters.jack="./assets/sprites/"+fighter.sprite+".png";
  if(!portraits.has(fighter.name)) portraits.set(fighter.name,{src:portrait(fighter)});
}
function applySmashFittings(){
  state.player.smashGuard=(story.get("smash_guard")?2:0)+(story.get("smash_oak")?2:0);
  state.player.hopOil=story.get("smash_hops");
}
const baseWalkSpeed = state.player.speed;
if (smash) Object.assign(scenery,smashScenery(room));
if (adventure) state.route = route;
if (started) beginSession();

// ?view=topdown shows the original straight-down camera for comparison.
const view = params.get("view") || "tilted";
const debug = params.get("debug") === "1"; // ?debug=1 shows footprints
if(room.plan) environment.underworks=await loadUnderworksArt(room.plan.number,room.plan.wild,sixth && room.plan.chasm);
const valleyArt = fifth && ["dry_fields", "dry_forest"].includes(room.id)
  ? await import("./render/valleyArt.js?v=valley-bearing-1").then(m => m.createValleyArt(room)).catch(() => null)
  : null;
const renderer = createRenderer(canvas, room, {
  valleyArt, crossingArt:await crossing?.prepare(),
  createWorldDetails:claudeReveal ? opts=>{const views=[createMidgameView(opts),rescueArt.createRescueView(opts)];return snap=>views.forEach(draw=>draw(snap));} : midgame ? createMidgameView : fifth ? opts=>rivals.createWorldDetails({...opts,oldRoad:sixth}) : null,
  createLetterProps: room.returnToSender ? (await import("./render/returnToSenderVisual.js")).createLetterProps : null,
  companyArt, view, propDefs, scenery, environment, terrainDef, atlasUrl, debug, sheet, characters,
  jackEightWay: room.eightWayTankard && (!fighter || fighter.id==="jack") ? "./assets/sprites/jack-eight-way.png" : null
});
await renderer.ready;
const clock = createAccumulator({ dt: 1 / 60, maxFrame: 0.25 });

// A browser can require a gesture even after travelling within the same tab.
const shell = (() => { try { return window.parent.dungeonPlayer; } catch { return null; } })();
// Continue can start in this very frame. Let the shell own its player from
// the title onward, but only carry a playhead between rooms of an active run.
// Town rooms reload the iframe too. Reuse the player only when the mix matches.
const regionalMix = sixth && room.musicPlaylist?.length ? room.musicPlaylist : null;
const mixKey = (layout || regionalMix) && room.musicPlaylist?.length
  ? campaign.id + ":" + room.musicPlaylist.join(",")
  : null;
const dungeonAudio = shell?.(musicTracks.length ? mixKey ?? room.dungeon?.id : null,
  musicTracks, started && params.has("playing"), regionalMix);
const music = dungeonAudio?.music ?? createMusic({ tracks: musicTracks });
const cultistScore=duelStory&&musicTracks.some(t=>t.id===CULTIST_SCORE)?createCultistScore(music):null;
music.setHidden(document.hidden);
const speech=createSpeech(music,duelStory ? crossing.voices : rivals?.voiceClips);
const cultistBarks=duelStory ? createCultistBarks(createSpeech(music,crossing.voices),crossing.voices) : null;
window.addEventListener("pagehide",speech.stop);
const zones = createZoneTracker({ defaultTrack: room.music || null, zones: room.musicZones || [] });
// Dialogue open / close chimes: preloaded now, muted together with the music, one voice at a time.
const sfx = createSfx({ volume: 0.4, isMuted: () => music.muted, isHidden: () => document.hidden });
const combatSounds = room.guild ? {...COMBAT_SFX,
  toot:FART_SFX.squeaker,sizzle:FART_SFX.sputter,blast:FART_SFX.thunder
} : fighter?.id==="farty" ? FARTY_COMBAT_SFX : COMBAT_SFX;
const itemSfx=createSfx({sounds:ITEM_SFX,volume:.46,isMuted:()=>music.muted,isHidden:()=>document.hidden,preload:"metadata"});
const combatSfx = createSfx({ sounds: combatSounds, volume: 0.5, isMuted: () => music.muted, isHidden: () => document.hidden });
const wardenSfx = room.blackthorn || room.plan?.trial || room.brawl || room.porter || duelStory || (smash || fifth) && room.enemies.some(e=>e.boss==="warden")
  ? createSfx({sounds:WARDEN_SFX, volume:combatSfx.volume, isMuted:()=>music.muted, isHidden:()=>document.hidden})
  : null;
const knockSfx = rewritten ? createSfx({sounds:KNOCK_SFX,volume:.6,isMuted:()=>music.muted,isHidden:()=>document.hidden}) : null;
const machinerySfx = (room.plan || room.casks) && createSfx({sounds:{chain:fx("freight-chain"),clunk:fx("keg-thump"),...(fifth&&room.id==="uw_2"?{pressure:WARDEN_SFX.wardenSteam}:{})}, volume:.28, isMuted:()=>music.muted, isHidden:()=>document.hidden});
const innSfx = room.dungeon?.id === "long_way_down" || room.house || room.hill || room.nightCart ? createSfx({ sounds: { bell:fx("inn-bell"),knock:fx("inn-knock") }, volume: .42, isMuted: () => music.muted, isHidden: () => document.hidden }) : null;
if (room.hill && loaded?.story?.flags?.k_rang) innSfx.play("bell"); // still ringing as the light changes
const gamepad = createGamepad({ filterSnapback: smash || adventure || !!campaign.development });
const rumble = createRumble({getPads:()=>[gamepad.raw]}); // controller vibration; the Vibration option in the menus turns it off
const writingCue = createWritingCue();
let dialogueWasOpen = false, fxWasMuted = false;
const musicOn = musicTracks.length > 0;
const playlistMode = musicOn && Array.isArray(room.musicPlaylist) && room.musicPlaylist.length > 0;
if (!started) installTitleArt();
function startGameMusic() {
  if (dungeonAudio?.continuing) music.unlock();
  else if (musicOn) startRegionMusic(music, room, openingMusic(room, loaded?.story.flags ?? campaign.initial, resume), dungeonAudio?.previous);
}
// The title screen has its own looping track (TITLE_MUSIC); the room's music takes over, with a crossfade, once play begins.
if (musicOn && !started) {
  music.play(TITLE_MUSIC);
  // The menu reload creates a fresh player. Try immediately on return,
  // keeping the gesture listeners below as a fallback for autoplay policies.
  if (params.has("returnToTitle")) {
    history.replaceState(null, "", location.pathname);
    music.unlock();
  }
} else startGameMusic();
const hint = document.getElementById("hint");
// Fullscreen keeps the 16:9 stage (the renderer re-fits on the resize event); the rest letterboxes.
// The game runs in a frame inside index.html; the OUTER page goes fullscreen so it survives this page reloading
// (room changes, exit to main menu). Opened directly (game.html) it falls back to fullscreening itself.
const fsDoc = (() => { try { return window.parent !== window ? window.parent.document : document; } catch { return document; } })();
function toggleFullscreen() {
  if (fsDoc.fullscreenElement) fsDoc.exitFullscreen();
  else if (fsDoc.documentElement.requestFullscreen) fsDoc.documentElement.requestFullscreen().catch(() => {});
}
// On-screen fullscreen button (also F). Hidden where the browser has no fullscreen API (e.g. iPhone Safari).
const fsButton = document.getElementById("fs");
if (!fsDoc.documentElement.requestFullscreen) fsButton.style.display = "none";
fsButton.addEventListener("click", () => { toggleFullscreen(); fsButton.blur(); }); // blur: Space/Enter must not re-click it
const onFsChange = () => { fsButton.title = fsDoc.fullscreenElement ? "Exit fullscreen (F)" : "Fullscreen (F)"; };
fsDoc.addEventListener("fullscreenchange", onFsChange);
window.addEventListener("pagehide", () => fsDoc.removeEventListener("fullscreenchange", onFsChange)); // the outer page outlives this frame
let padMode = false;
// Keep the fallback for later tracks too. Running audio ignores repeat calls.
const unlockAudio = () => music.unlock();
window.addEventListener("keydown", unlockAudio);
window.addEventListener("pointerdown", unlockAudio);
// Dialogue: E / Space / Enter talks to the NPC you are facing, then skips / advances.
const stageEl = document.getElementById("stage");
const rescueUI = claudeReveal ? (await import("./ui/rescue.js")).createRescueUI(stageEl) : null;
const rescueSfx = claudeReveal ? createSfx({sounds:RESCUE_SFX,volume:.55,isMuted:()=>music.muted,isHidden:()=>document.hidden}) : null;
const arcSfx = duel || expanse ? createSfx({sounds:{arc:{file:"Electrical_arc_zap_a_%231-1798262035731.wav",gain:.7},panelArc:{file:"Electrical_arc_zap_a_%231-1798262035731.wav",gain:.28}},volume:combatSfx.volume,isMuted:()=>music.muted,isHidden:()=>document.hidden}) : null;
if (fifth) stageEl.classList.add("t5");
if (room.ireland) stageEl.classList.add("ireland");
const collisionLegend = document.getElementById("combat-collision-legend");
if (canShowCombatOutlines) collisionLegend.dataset.mode = shootTest ? "shoot" : "hit";
// Dialogue UI art (assets/ui/dialogue-ui.json, drawn by the art side). Without it the plain built-in box is used.
const skin = skinVars(uiManifest, (file) => new URL(`./assets/ui/${file}`, document.baseURI).href);
const story = createStory();
const portraitLookup = !skin["--portrait-img"] ? () => undefined :
  smash ? speaker => portraits.get(speaker) : await loadDialoguePortraits(state, story, portraits);
const portraitFor = speaker => portraitLookup(speaker === "Publican" &&
  fifth && isAwakening(room.id) && story.get("t5_scene_wild_pint") ? "Irish publican" : speaker);
let measureName = null, paginateText = null;
if (isSkinned(skin)) {
  for (const [k, v] of Object.entries(skin)) stageEl.style.setProperty(k, v);
  stageEl.classList.add("skinned");
  const px = skin["--font-px"];
  // Use the same typeface and weight as the live text, including fallback fonts.
  const styles = getComputedStyle(stageEl);
  const font = styles.getPropertyValue("--game-font");
  const weight = styles.getPropertyValue("--reading-weight");
  const readingFont = `${weight} ${px}px ${font}`;
  try { await document.fonts.load(readingFont); } catch { /* system fallback */ }
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = readingFont;
  const measure = (str) => ctx.measureText(str).width;
  const names = document.createElement("canvas").getContext("2d");
  names.font = `800 ${px}px ${font}`;
  measureName = str => names.measureText(str).width;
  const box = textBox(uiManifest);
  const inset = textBox(uiManifest, true);
  paginateText = (text, speaker) => {
    // The opening has a responsive, single-beat box. Let CSS reflow
    // the whole line even if the phone rotates mid-speech.
    if (duelStory || c01Pending && story.get("t5_scene_wild_pint")) return [text];
    if (fifth && story.get("t5_scene_wild_wake") && text.includes("blockhead")) return [text];
    const rect = portraitFor(speaker) ? inset : box;
    return paginate(text, measure, rect.width - 5, rect.maxLines);
  };
}
// Long lines are split into pages here; the dialogue logic itself knows nothing about widths.
// Story flags (quest progress, discoveries) decide which lines play and are set when a conversation ends.
// Progress: restore the last save (if any), then keep saving as things change.
if (loaded) { story.load(loaded.story); }
else if (tasting) story.apply(rivals.practiceStart);
else if (campaign.initial) story.apply(campaign.initial); // a fresh start of a campaign with a starter kit (the Combat Test)
layout?.restoreTownLayout(room,story,loaded);
const townSquare = layout?.SQUARE ?? "trade_square", townArrived = layout?.ARRIVED ?? "trade_arrived";
let townShot = layout && room.id===townSquare && !story.get(townArrived) ? layout.arrivalShot() : null;
const stillTown = townShot && matchMedia("(prefers-reduced-motion: reduce)");
if (fifth && loaded) rivals.restoreOpening(story);
if (rivals) rivals.upgradeTest3Health(story, registry, room, loaded);
// Starter kits replace the default glass. Restore saved equipment separately
// from the highest story tier before clamping the shared drink reservoir.
if (!loaded) state.player.loadout = createLoadout(story.get("mug_tier"));
const loadout = state.player.loadout;
if (dungeonTemplate && room.plan && !room.plan.wild && !loaded) loadout.ownedWeapons.push("wooden_tankard","hopglass_decanter");
if (shootTest && !loaded) {
  loadout.ownedWeapons.push("hopglass_decanter");
  equipWeapon(loadout,"hopglass_decanter");
}
for (const k of room.pickups || []) if (story.get("got_" + k.id)) state.collected.add(k.id);
state.pickups = buildPickups(room, state.collected);
if (!loaded && campaign.kit) {
  for (const [id, qty] of Object.entries(campaign.kit)) addItem(state.player.inventory, id, qty);
}
if (sandbox) {
  state.player.invulnerable = !!story.get("lab_immune");
  if (!loaded) supply(state.player.inventory);
}
const mechanisms = room.dungeon || room.mechanisms;
if (mechanisms) installMechanisms(state,story);
if (loaded) {
  restoreState(state, loaded);
  // Repair legacy slots whose last crafted fitting overwrote a higher reward.
  const highest = Math.max(...loadout.ownedWeapons.map(id => mugDef(id).tier));
  if (!sandbox && highest > (Number(story.get("mug_tier")) || 1)) story.apply({ mug_tier:highest });
}
if (midgame) initMidgame(state);
if(room.progression) installProgression(state,story); // after the midgame kit: the curve owns hearts
if (stress) stress.startStress(state);
if (duelStory && campaign.postDuel) crossing.startAfterFight(state);
else if (crossing) crossing.start(state);
if (fighter) {
  applySmashFittings();
  state.player.guard=guardCapacity(state.player);
}
if (room.clearFlag && story.get(room.clearFlag)) state.waves.next = state.waves.list.length; // already cleared: no waves again on reload
Object.assign(conversations, room.conversations);
roads?.refreshParty(state,story);
if(room.wayroad && state.player.y===56)state.player.facing={x:0,y:-1};
if(roads && room.tradePlaza && state.player.y===4)state.player.facing={x:0,y:1};
const baseDialogue = createDialogue({ conversations, paginate: paginateText, story,
  onNarrative:sixth&&network?cue=>{
    if(cue)speech.say(cue.scene,cue.speaker,cue.text);else speech.stop();
  }:null
});
const spoken = round && !fifth && musicOn ? round.roundDialogue(baseDialogue,story,room,music) : baseDialogue;
let stationVersion;
function refreshStations() {
  if ((!room.returnToSender && !fifth) || stationVersion === story.version) return;
  rivals.syncReturnToSenderStations(state, story);
  stationVersion = story.version;
}
refreshStations();
const dialogue = !fifth && room.returnToSender ? rivals.wrapReturnToSenderDialogue(spoken, story, {
  commit() {
    const save = makeSave(state, story);
    if (!save) return false;
    // Adventure checkpoints stay in this tab until the player saves.
    if (adventure) return !!saves.read() && session.write(save, music.introTime);
    if (saves && !saves.write(save) && !saves.isCurrent(save)) return false;
    if (!session.write(save, music.introTime)) {
      if (!saves) return false;
      session.clear(); // Reload the accepted durable checkpoint instead of a stale mirror.
    }
    lastStoryVersion = story.version;
    sinceSave = 0;
    return true;
  },
  onFailure: () => flash("Letter still unsent. Check browser storage and try again.")
}) : spoken;
const resources = () => ({ supplyLabel: rivals?.supplyLabel, hops: countOf(state.player.inventory, "hops"), water: countOf(state.player.inventory, "water") }); // hops / water live in the backpack
if (storyRun || room.dungeon) restoreVictories(state, story);
const testGoalKind = shootTest ? "aim" : combatPilot ? "pilot" : sandbox ? "sandbox" : dungeonTemplate ? "dungeon" :
  campaign.development && room.id === "brewery_dungeon_01" ? "brewery" : null;
// Keep legacy slots on their original journal and recovery behavior.
const updatedGameplay = !!campaign.development || fifth || route === EXPANDED_ROUND;
const pilot = campaign.id === "test" && !testGoalKind;
const storyGoal = duelStory ? ()=>({test:true,title:"Old Wayroad",text:state.midgame.phase==="road"?"Clear the road":state.midgame.phase==="approach"?"Investigate the gate":state.midgame.phase==="escalation"?"Hold your ground":"The Hooded Stranger",task:state.midgame.phase==="road"?"Defeat the two creatures on the road.":state.midgame.phase==="approach"?"Follow the old stone road north.":state.midgame.phase==="escalation"?"Fight the approaching hoods.":"Sidestep the lightning marks; strike through the opening."}) : expanse ? ()=>({test:true,title:"The Expanse",text:"Explore the old causeways",task:"Follow the stone roads. Clear cultists; inspect landmarks."}) : duel ? ()=>({test:true,title:"The stranger",text:"Dodge the marks",task:"Strike after the flash."}) : crossing ? ()=>({test:true,title:"The Lost Road",text:"Hold the crossing",task:"Fight alongside Melvin."}) : stress ? () => ({test:true,title:"Engine Stress Test",text:"Endurance mode",task:"Choose a crowd size above."}) : midgame ? () => ({test:true,title:campaign.id === "midgame-levels" ? "Leveling Trial" : "Midgame Trial",text:"Six waves in the Tasting Pit.",task:"Beat the Head Brewer."}) :
  roads ? () => roads.investigation(story) : layout?.goal ? () => layout.goal(room,story) : town ? () => ({test:true,title:"Trade Town · "+room.name,
    text:"Explore the market. Read the board in the square for directions.",
    task:"Use a shop bench to buy or sell. This prototype has its own save."}) :
  pilot ? () => pilotGoal(quests, story) :
  round ? (mode = padMode) => round.roundGoal(story,room,mode) :
  room.cast ? (mode = padMode) => companyObjective(story, room.id, mode, room) :
  originalStory ? () => dryObjective(story, room.id) :
    testGoalKind ? (mode = padMode) => testJournalGoal({room,story,kind:testGoalKind,
      complete:combatPilot && state.enemies.every(e=>e.hp<=0),padMode:mode}) : null;
const guidedGoal = mode => {
  const goal=storyGoal(mode);
  if(fifth)goal.puzzleHelp=rivals.puzzleHelp(room,story.get,state.player);
  return goal;
};
const objective = (routed || pilot) && storyGoal ? mode => questSelection(guidedGoal(mode), story) : storyGoal;
if (storyRun && started) recordVisit(story, room.id);
// Test 4 shares the expanded world. Only named Adventure slots opt into this UI.
const quietAdventure = fifth || adventure && route === EXPANDED_ROUND;
const openingPractice=fifth && (!chapterRun || chapterRun.id==="labyrinth" || chapterRun.id==="ireland");
const firstFight=createFirstFight(state,story,openingPractice,loaded?.enemies?.wl_first);
// The village has nothing to fight or carry. Everything else, including the
// touch Use and menu buttons, stays available.
const unarmed=["attack","ranged","splash","dodge","block","Brew","Backpack","Drink","Check"];
const allowed=room.ireland ? action=>!unarmed.includes(action) && firstFight.allowed(action) :
  midgame && !duelStory ? action=>!["Brew","Backpack","Drink","Check","Journal"].includes(action) && firstFight.allowed(action) : firstFight.allowed;
if (openingPractice && isAwakening(room.id) && (firstFight.enabled() || !story.get("co_pint"))) stageEl.classList.add("first-lessons");
const fieldGuide = createFieldGuide(state, story, { quietAdventure });
const touchScreen = matchMedia("(pointer:coarse)");
let device = touchScreen.matches ? "touch" : "keys";
setControlsMode(device);
const journalScope = !updatedGameplay ? null : adventure ? saves.scope :
  chapterRun ? campaign.id + ".chapter." + chapterRun.id : tasting ? "test3.taste" : campaign.id;
const notes = fifth ? rivals.createNotes(world, story, {chapter:chapterRun, loaded}) : null;
// Notes and scenes share the travel policy. Only the full Development
// campaign can write durable checkpoints without an explicit Save.
function saveProgress() {
  return (!adventure || !!saves.read()) && session.writeArrival(makeSave(state, story), devStory ? saves : null);
}
function saveNotes() {
  if (!saveProgress()) hud.say("Checkpoint unavailable. Check browser storage.", 3500);
}
let reading = null;
const journal = network ? (await import("./ui/networkJournal.js")).createNetworkJournal({townEdition:rivals?.townEdition,stage:stageEl,story,device:()=>device,world:registry,room,player:state.player,valley:()=>({goal:rivals.roundGoal(story,room,false),context:(goal,side)=>rivals.context(goal,state,story,side),notes:notes.pages()}),onClose:()=>{manualSave();compass?.journalClosed();}}) :
  createJournal(stageEl, quests, story, resources, objective, fieldGuide, () => device,
  storyRun || room.plan ? state : null, journalScope, () => compass?.journalClosed(), notes && {notes, test6:sixth, context:rivals.context, step:rivals.journalStep}, roads && (()=>roads.roadMap(state,story)));
let practice = null, skipHeld = null, requiredLesson = false;
function skipLesson() {
  if (requiredLesson || !fieldGuide.skip()) return false;
  practice = null;
  skipHeld = null;
  return true;
}
const upperHud = document.getElementById("upper-hud");
const lessons = createTutorialView(stageEl, {
  upperHud, allowed,
  resume: resumeLesson, skip: skipLesson, openMenu: openPause, openPack: openInventory, brew, drink: () => cycleDrink(1), openJournal: () => allowed("Journal") && journal.toggle()
});
const guide = originalStory && room.npcs.find(n => n.id === "dry-guide");
const guideLabel = document.getElementById("guide-label");
if (guide) guideLabel.textContent = guide.name;
const chapter = document.getElementById("chapter");
const tips = smash ? tutorialPreference(window) : null;
const currentRoute = fifth && objective && !network ?
  (await import("./data/test5/route.js")).createTest5Route(world,state,story,objective,propDefs) : null;
const compass = duelStory ? createObjectiveCompass(stageEl,registry,room,story,objective,state,null,{guidanceOverride:()=>crossing.guide(state)}) : roads || network ? createObjectiveCompass(stageEl,registry,room,story,objective,state,null,
  {campaign:true,guidanceOverride:(roads ?? network).guide(registry,room,story,state)}) : smash ? createObjectiveCompass(stageEl,registry,room,story,objective,state,createSmashRoute(state,story)) :
  (storyRun || pilot) && objective ? createObjectiveCompass(stageEl, pilot ? registry : world, room, story, objective, state, null, {
    adventure: quietAdventure, campaign: routed || pilot, guidanceOverride: currentRoute
  }) : null;
const mechanismFlags = [...new Set([...(room.props || []).map(p => p.mechanismFlag),
  ...(room.standing||[]).map(p=>p.flag),...(room.wayroad?["t5_p4_loaded"]:[])].filter(Boolean))];
let pendingJournal = false, endpointShown = !!story.get("dock_trail");
let celebrated = story.get("dry_done"), rumbleTime = 0;
// Clear obsolete pins on load and whenever progress changes, before saving.
// Merely inspecting a quest or drawing the compass never changes story state.
function journalProgress() {
  const goal = objective?.(false);
  if (!network && goal?.questPicker && story.get("tracked_side") > 0 && !goal.questPicker.active)
    story.apply({ tracked_side: 0 });
  return journalStepKey(goal);
}
let journalStamp = journalProgress(), journalVersion = story.version;
const updates = fifth && !network ? rivals.objectiveUpdates(story, objective, room) : null;
const banner = updates && document.createElement("div");
let shownUpdate;
if (banner) {
  banner.id="objective-update";
  banner.hidden=true;
  banner.setAttribute("role","status");
  stageEl.append(banner);
}
function drawUpdate(hidden,now) {
  const card=updates(hidden,now);
  if (card!==shownUpdate) {
    shownUpdate=card;
    banner.hidden=!card;
    if(card){
      banner.classList.toggle("side",!!card.id);
      banner.classList.toggle("compact",card.compact);
      const heading=document.createElement("b");
      heading.textContent=card.compact?"Journal updated":card.label;
      banner.replaceChildren(heading,card.compact?"":card.text);
    }
  }
  return !!card;
}
let journalTracked = !!story.get("track_nell"), lastBoutClear = false;
const enteringSmashFloor = smash && !story.get(room.plan.chambers.find(c=>c.label==="Landing").visit);
let testJournalIntro = !!testGoalKind && (newGame || enteringSmashFloor);

function updateJournalProgress() {
  const hidden = pausedForUI() || !!practice || !!company?.active || state.player.defeated;
  const boutClear = combatPilot && state.enemies.every(e=>e.hp<=0);
  if (started && objective && (journalVersion !== story.version || lastBoutClear !== boutClear)) {
    const next = journalProgress();
    const tracking = !!story.get("track_nell");
    if (!updates && next !== journalStamp && journalTracked === tracking) pendingJournal = true;
    journalStamp = next;
    journalVersion = story.version;
    journalTracked = tracking;
    lastBoutClear = boutClear;
  }
  if (!hidden && allowed("Journal")) {
    if(firstFight.enabled() && !story.get("t5_journal_tip")){
      story.apply({t5_journal_tip:true});
      testJournalIntro=true;
      pendingJournal=false;
    }
    const shortcut = device==="touch"?"☰ → Journal":padMode ? caption("View") : "Tab";
    if (storyRun && !endpointShown && story.get("dock_trail")) {
      endpointShown = true;
      pendingJournal = false;
      hud.journalNotice("End of this preview · You can still explore", 4100);
    } else if (notes && story.get("t5_notes_pending")) {
      pendingJournal = false;
      if(firstFight.enabled())testJournalIntro=false;
      story.apply({t5_notes_pending:false});
      saveNotes();
      hud.journalNotice(device==="touch"?"Tap ☰ → Journal → Field Notes to reread clues.":"Journal updated! New Field Notes available. Reread clues about puzzles and the valley here.", 5600);
    } else if (pendingJournal) {
      pendingJournal = false;
      testJournalIntro = false;
      hud.journalNotice("Journal updated · " + shortcut, 2600);
    } else if (testJournalIntro) {
      testJournalIntro = false;
      if(smash){
        const job=room.plan.job;
        if(job.index===0 && !story.get("smash_round")){
          hud.journalNotice("Meet "+room.npcs[0].name+" for a free drink and a note from Nell.",6500);
        }else hud.journalNotice(job.title+" · "+jobStep(room,story)+" · Journal "+shortcut,6500);
      }else hud.journalNotice("Journal for the next step · " + shortcut,2600);
    }
  }
  hud.showJournalNotice(!hidden && allowed("Journal"));
}

function updateAdventure(dt) {
  if (!celebrated && story.get("dry_done") && !pausedForUI()) {
    if (!rumbleTime) { saveNow(); renderer.shake(0.6); rumble.play("kill"); }
    rumbleTime += dt;
    if (rumbleTime < 0.65) return;
    celebrated = true;
    pauseMenu.openSummary([
      "The carts are running. The brewers are home.",
      story.get("dry_public") ? "Melvin has his title back." : "Melvin's secret is safe.",
      "One pint down. One Master Tap Key in hand.",
      "Act II awaits beneath the brewery."
    ], "Act I · The Dry Valley");
    pauseOpen = chapter.hidden = true;
  }
}
const dialogueInput = createDialogueInput();
const dialogueView = createDialogueView(stageEl, {
  hero:fighter?.name, portraitFor, measureName, skin, hideNarrator:!!network,
  onMove(delta) {
    if (started && !pauseOpen && !journal.open && !invOpen && dialogue.choosing) moveChoice(delta);
  },
  onAdvance(index) {
    if (started && !pauseOpen && !journal.open && !invOpen && dialogue.isOpen &&
        (!dialogue.choosing || index !== undefined)) interact(index);
  }
});
const hud = createHud(stageEl);
const thought = createThought(stageEl), thoughtsSeen = new Map();
const trialHud = trials && createTrialHud(stageEl,state,story);
const originalReveal = duelStory && !claudeReveal;
const cultistBars = originalReveal ? createCultistBossStack(stageEl) : null;
const bossBar = duelStory ? createBossBar(stageEl,originalReveal?"Hooded stranger":"The Hooded Stranger",[1/3,2/3],{exactLabel:originalReveal}) : room.porter ? createBossBar(stageEl,"Mr Tully, Night Porter",[1/3,2/3]) : room.blackthorn ? createBossBar(stageEl,"Malachy Blackthorn",[1/3,2/3]) : room.guild ? createBossBar(stageEl,"Ma Bríd",[1/3,2/3]) : room.brawl && createBossBar(stageEl, "Bartley McCask", [1 / 3, 2 / 3]);
const tradePrompt = document.getElementById("prompt");
tradePrompt.addEventListener("click", () => {
  if (started && !pausedForUI() && findInteractable(state)?.target.device?.market) interact();
});
const hasEconomy = !!town || room.plan || (storyRun && room.cast);
// Keep the lesson outside the centered row. The parked compass inserts
// itself before the wallet and continues to measure its own slide.
const partyRow = fifth ? document.createElement("div") : upperHud;
if (fifth) {
  partyRow.className = "test5-status";
  upperHud.append(partyRow);
}
const wallet = hasEconomy || routed || pilot ? document.createElement("span") : null;
if (wallet) {
  wallet.className = "coin wallet";
  wallet.setAttribute("role", "img");
  wallet.hidden = true;
  partyRow.append(wallet);
  if (!room.plan || room.plan.rootV2) settlePayments(story);
}
let paidVersion = story.version;
// Solo test rooms have no cast. They still use Jim's portrait and party controls.
const partyCast = room.cast ?? [];
const renderParty = createPartyHud(partyRow, partyCast, portraits, () => {
  if (pausedForUI() || state.player.defeated) return;
  openPause();
  pauseMenu.openParty();
},fighter?.name);
const puffSheet = companyArt["mr-farty-pants-fart"];
const roaming = originalStory && puffSheet && room.cast?.some(c => c.id === "pants") &&
  !room.indoor && !room.dungeon && room.id !== "dry_fields" &&
  createRoamingView(stageEl,state,story,puffSheet,music,portraits);
const c01Pending = fifth && rivals.needsC01(storyEdition,room,story);
// Reserve the frame before importing or decoding the pub. Only attach
// the shared stage (needed for the wake fade) once its replacement is ready.
const showPub = started && c01Pending;
if (showPub) stageEl.classList.add("c01-active");
const openingView = showPub ? await (await import("./render/c01.js")).loadC01(stageEl) : null;
const stage = roads || midgame ? null : room.cast && createCompanyStage(stageEl,state,story,music,renderer,companyArt,c01Pending);
const company = fifth ? rivals.createPerformance({
  openingLessons:true, pubPrelude:trial, notes,
  deferOpening:c01Pending && !started,
  openingThud:()=>machinerySfx?.play("clunk"),
  openingView, speech:sixth ? speech : null,
  state,story,conversations,dialogue,stage,music,
  commit: saveProgress,
  notify:(text,ms)=>hud.say(text,ms),
  draw:rivals.createInserts(stageEl,state,story)
}) : stage && createCompany({ state, story, conversations, dialogue, paginate: paginateText,
  stage, director:round?.director, notify: (text, ms) => hud.say(text, ms) });
let talkingTo = null; // the NPC whose conversation is open
function releaseNpcFacing() {
  reading = null;
  if (!talkingTo) return;
  renderer.setNpcFacing(talkingTo.id, null);
  talkingTo = null;
}
function moveChoice(delta) {
  dialogueInput.move();
  dialogue.moveChoice(delta);
  sfx.play("move");
}
// A conversation can move the town along: news to tell, a new hour, or somebody
// who has just decided to be elsewhere (the room is rebuilt behind a short fade).
let townLooks = network?.looks(room, story.snapshot());
function settleTown() {
  const [first, ...rest] = network.news(story);
  if (first) hud.say([first, ...rest].join("  ·  "), 4200);
  manualSave();
  const next = network.afterTalk(room, story, state.player, townLooks);
  if (next) goToRoom(next);
}
function interact(choice, space = false) {
  if(daybreak || leaving || townShot?.moving) return;
  if (dialogue.isOpen) {
    if (!dialogueInput.confirm(dialogue.choosing, choice !== undefined)) return;
    const firstRound = smash && !story.get("smash_round");
    const r = fifth ? company.advance(choice) : choice === undefined ? (company?.advance() ?? dialogue.advance()) : dialogue.chooseIndex(choice);
    if (r === "next") sfx.play("advance"); else if (r === "chose") sfx.play("select"); // "typed" (skipping the typewriter) is silent; "closed" has its own chime
    if (r === "closed") {
      if(duelStory){
        speech.stop();clearActions();
        if(state.midgame.phase==="road_clear")crossing.finishRoad(state);
        else if(state.midgame.phase==="meeting")crossing.beginFight(state);
        else if(state.midgame.phase==="escape"){arcSfx?.play("arc");crossing.finishEscape(state);}
        else crossing.finishScene?.(state);
      }
      if (reading && notes.finish(reading) && !story.get("t5_notes_pending")) saveNotes();
      dialogueInput.closed(space);
      releaseNpcFacing();
      if (roads) {
        roads.refreshParty(state,story);
        manualSave();
        if (room.id==="trade_beer" && !story.get("t5_p4_complete") && story.get("t5_p4_farty_away") && !story.get("t5_p4_case"))
          dialogue.open(room.npcs[0].dialogue,"Greta");
      }
      if (network) settleTown();
      if (firstRound && story.get("smash_round")) {
        clearActions();
        saveNow();
        testJournalIntro = true;
        showSmashCard("story");
      }
    }
    return;
  }
  if (!dialogueInput.allowWorldPress() || state.player.defeated) return;
  if (company && journal.open) return;
  if (company?.active) return;
  const hit = findInteractable(state) ?? nearFolklore(state,folklore);
  if (fifth && hit) {
    const scene = rivals.stationScene(hit.target,story);
    if (scene) {
      if (!rivals.safe(state)) return hud.say("Wait until it’s safe.",1200);
      if (scene==="ride") return goToRoom(room.freightRide);
      company.begin(scene);
      return;
    }
    if ((hit.target.id==="uw_complete"||hit.target.door||hit.target.device?.to) && !rivals.safe(state)) {
      if (registry[hit.target.door?.room]?.cottage) hud.say("Wait until it’s safe.",1200);
      return;
    }
  }
  if (hit?.target.device) {
    const device = hit.target.device;
    if (device.thought) { // odds and ends: one line over Jim's head, and he can keep walking
      const { text, coins } = think(story, hit.target, thoughtsSeen);
      thought.show(text, state.player);
      if (coins) itemSfx.play("coin"); else sfx.play("select");
      return;
    }
    // Static Underworks documents normally use a transient device caption.
    if (notes?.devices.has(hit.target.id)) {
      conversations.t5_document = {lines:[notes.devices.get(hit.target.id)]};
      if (dialogue.open("t5_document", "Jim")) reading = hit.target.id;
      return;
    }
    if (device.market) {
      invMenu.reset();
      market = createMarket(state.player.inventory, story, closeInventory, () => {
        state.player.guard = Math.min(state.player.guard,guardCapacity(state.player));
        saveNow();
        sfx.play("select");
      }, town || room.tradeVisit ? device.market : undefined);
      invOpen = true;
      invDrawn = "";
      sfx.play("select");
      return;
    }
    if (device.town) { // jobs that spend an item or carry something (src/sim/village.js)
      const job = villageAction(state, story, device);
      if (job.say) hud.say(job.say, 2600);
      if (job.sound) combatSfx.play(job.sound === "fire" ? "launch" : job.sound === "work" ? "heavy" : "heal");
      else sfx.play("select");
      return job.to ? goToRoom(job.to) : undefined;
    }
    if (device.panel && sandbox) { openPause(); pauseMenu.openPanel(); return; }
    if (device.to && story.matches(device.when)) {
      if(room.plan?.wild && device.to.set?.wild_crossed) {
        daybreak={time:0,to:device.to};
        clearActions();stage.sound("slide");renderer.shake(.25);
        stageEl.append(daylight);
        return;
      }
      if (device.ring) innSfx?.play("bell");
      return goToRoom(device.to);
    }
    const previous = story.version;
    const closedGates=(state.gates||[]).filter(g=>g.openWhen&&!story.get(g.openWhen));
    const fixture=room.plan?.fixtures?.find(f=>f.deviceId===hit.target.id);
    const sequence=room.plan?.sequence, scale=room.plan?.scale;
    const misses=sequence && story.get(sequence.flag+"_misses");
    const message = useDevice(state,story,hit.target);
    // A quick unlock can otherwise leave the key quip over Jim’s next line.
    if (room.plan?.prison && device.flag==="cell_unlocked" && story.get(device.flag)) hud.dismissRemark(true);
    if (roads && previous!==story.version) manualSave();
    if (fifth && (device.flag==="uw_hook"||device.flag==="uw_wheel") && previous!==story.version)
      company.signal(device.flag);
    if (fifth && device.flag==="uw_complete" && story.get("uw_complete")) {
      company.begin("lift");
      return;
    }
    if (smash && device.flag==="cap_done" && previous!==story.version && story.get("cap_done")) {
      saveNow();
      clearActions();
      pauseMenu.openSummary(smashResults(registry,story,state.player,smashSeed),room.plan.job.title);
      pauseOpen=true;
    } else if (message && hit.target.id === "wild_threshold") {
      lockedDoorHint(hit.target, message);
    } else if (message) hud.say(message,room.plan ? 4100 : 2300);
    const succeeded=previous!==story.version;
    if (succeeded && device.flag==="cell_unlocked") itemSfx.play("lock");
    else if (succeeded && (fixture?.kind==="chest" || (room.props||[]).some(p=>p.chest&&p.chest===device.flag)) && story.get(device.flag)) itemSfx.play("chest");
    else if (succeeded && closedGates.some(g=>story.get(g.openWhen)) && !room.plan?.wild) itemSfx.play("gate");
    else if (succeeded && device.item && state.opened.has(device.flag)) itemSfx.play("pickup");
    else if (succeeded && (fixture?.kind==="lever" || ["lever","rope","steam"].includes(device.control)) && !room.plan?.wild) itemSfx.play("lever");
    else if (machinerySfx && succeeded) {
      const rejected=sequence && misses!==story.get(sequence.flag+"_misses");
      const heavy=scale && state.blocks.reduce((n,b)=>n+(b.n===b.steps?b.weight:0),0)>scale.goal;
      if(room.dungeon?.id==="dungeon-2-0" && (device.flag==="bell_paid" || device.control==="sequence" && !rejected))
        sfx.play("open");
      else if(room.plan?.wild && !room.plan.chasm && device.control==="sequence" && !rejected)
        stage.sound(device.symbol==="echo"?"resonance":device.symbol);
      else if(room.plan?.wild && ["wl_handle","wl_bound"].includes(device.flag)) stage.sound("slide");
      else machinerySfx.play(rejected || heavy ? "clunk" : "chain");
      if(room.dungeon && device.flag===room.dungeon.completion && story.get(device.flag)) renderer.shake(.5);
    }
    else sfx.play("select");
    return;
  }
  if (hit?.target.door) {
    if (!passageOpen(hit.target, story)) {
      lockedDoorHint(hit.target, story.get("co_publican") ?
        "Follow Eastern Lane to the cottage first." : "Check the tavern south of here first.");
      return;
    }
    return goToRoom(hit.target.door);
  }
  if (!hit || !hit.target.dialogue) return;
  if(hit.target.dialogue==="folklore_gold"){
    const speaker=state.party?.some(c=>c.id==="melvin")?"Melvin":"Local knowledge";
    const conv=folkloreConversations.folklore_gold;
    conversations.folklore_gold={...conv,variants:conv.variants.map((v,i)=>i?v:{...v,lines:v.lines.map(l=>l.speaker==="Local knowledge"?{...l,speaker}:l)})};
  }
  if (!dialogue.open(hit.target.dialogue, hit.target.name || "")) return;
  if (notes) reading = hit.target.dialogue;
  if (hit.kind === "npc") { // the NPC turns to look at Jim
    talkingTo = hit.npc;
    const p = state.player;
    renderer.setNpcFacing(hit.npc.id, { x: p.x - hit.npc.x, y: p.y - hit.npc.y });
  }
}
// "E: ..." label for whatever is in reach.
function promptFor(hit) {
  const target = hit?.target;
  if (target?.device?.item && story.get(target.device.flag))
    return target.device.flag.startsWith("wl_") ? "Seal recovered" : "Chest opened";
  if (!target?.dialogue && !target?.device) return null;
  if(target.dialogue==="folklore_gold")return `${device === "touch" ? "Use" : talkKey()}: inspect pot of gold`;
  const action = (fifth && rivals.talkPrompt(target,story)) || (hit.kind === "npc"
    ? rivals?.talkPrompt?.(target, story) ?? "talk to " + target.name
    : target.prompt || "inspect");
  return `${device === "touch" ? "Use" : talkKey()}: ${action}`;
}
// ---- The mug: drinks, brewing, pickups, taps ---------------------------------------------------------
const drinkUnlocked = (id) => id === "lager" || !!story.get("drink_" + id);
function chooseDrink(n) {
  const d = DRINKS[n - 1];
  if (!d) return;
  if (!drinkUnlocked(d.id)) { flash(`${d.name} isn't unlocked yet`); return; }
  setDrink(loadout, d.id);
  flash(`Drink: ${d.name} - ${d.note}`);
}
function brew() {
  if (!allowed("Brew")) return;
  const r = resources();
  if (loadout.fill >= capacity(loadout)) flash("The mug is already full");
  else if (r.hops < 1 || r.water < 1) flash("Brewing needs Hops and Water (1 each)");
  else { removeItem(state.player.inventory, "hops", 1); removeItem(state.player.inventory, "water", 1); topUp(loadout, BREW_FILL); flash(`Brewed a top-up (+${BREW_FILL})`); }
}
let freeze = 0; // seconds of hitstop left (presentation only: the sim just isn't advanced)
let lastTap = Number(story.get("tap_refill")) || 0, lastTier = Number(story.get("mug_tier")) || 1;
const PICKUP_TEXT = { hops: "+1 hops", water: "+1 water", forgotten_pint: "A forgotten pint! The mug tops up", beer_refill: "A beer refill (+2)" };
// Once per frame: what the sim reports (pickups), what the story changed (a tavern tap, a better mug).
function syncMug() {
  let hitHeard = false;
  const events = state.events.splice(0);
  if (fifth && events.some(e=>e.type==="t5Charge")) machinerySfx?.play("pressure");
  if (wardenSfx && events.length) {
    const cue = wardenCue(events);
    if (cue) wardenSfx.play(cue);
  }
  if (events.length) for (const cue of combatCues(events)) combatSfx.play(cue);
  for (const ev of events) {
    if (ev.type==="mgWave") { midgameHud.wave(ev, state.tick); continue; }
    if (ev.type==="mgUnlock") { midgameHud.unlock(ev.id); sfx.play("menuselect"); continue; }
    if (ev.type==="mgTell") { combatSfx.play("splash"); continue; }
    if(ev.type==="arcStrike"){arcSfx?.play("arc");if(duelStory)renderer.shake(.14);continue;}
    if(ev.type==="rescue"){
      const [sound,jolt,buzz,stop]=RESCUE_CUE[ev.cue]??[];
      if(["melvinDown","jimDown","bat","hit","strain","volley"].includes(ev.cue))arcSfx?.play("arc");
      if(sound)for(const name of [sound].flat())rescueSfx?.play(name);
      if(jolt)renderer.shake(jolt);
      if(buzz)rumble.play(buzz);
      if(stop)freeze=Math.max(freeze,stop);
      continue;
    }
    if(ev.type==="rescueLine"){cultistBarks?.line(ev.text,ev.speaker);hud.say(ev.speaker+": "+ev.text,2400);continue;}
    if(ev.type==="rescueOver"){exitToTitle();continue;}
    if(ev.type==="pour"){combatSfx.play("launch");continue;}
    if(ev.type==="strangerLine"){cultistBarks?.line(ev.text);hud.say("The Hooded Stranger: "+ev.text,2600);continue;}
    // The stage transition is reconciled from midgame.phase below, so
    // draining this transient event queue can never strand the encounter.
    if(duelStory && ["cultistMeet","cultistEscape","cultistHandoff"].includes(ev.type))continue;
    if(ev.type==="cultistWon"){
      pauseMenu.openSummary(["The man from the pub is down.", "A second hood steps onto the road."],"Encounter won");
      pauseOpen=true;continue;
    }
    if (ev.type==="mgWon") {
      pauseMenu.openSummary(midgameSummary(ev.ticks, state.player.hp, state.player.maxHp, midgameRetries, state.progression?.current), "Trial Complete");
      pauseOpen = true; continue;
    }
    if (ev.type==="earned") { trialHud?.earned(ev); midgameHud?.earned(ev, state.tick); continue; }
    if (ev.type === "guildSound") {
      if (ev.sound==="clunk" || ev.sound==="chain") machinerySfx.play(ev.sound);
      else combatSfx.play(ev.sound);
      continue;
    }
    if (ev.type === "duelBrace") { hud.journalNotice("Planted · Read the lane", 800); continue; }
    if (ev.type === "duelOpening") {
      hud.journalNotice(ev.blocked ? "Clash · Counter now" : "Evaded · Counter now", 850);
      continue;
    }
    if (ev.type === "duelCounter") { hud.journalNotice("Counter!", 900); continue; }
    if (ev.type === "brawl") {
      const { sound } = ev;
      if (["warn","roar"].includes(sound)) wardenSfx.play("wardenWarning");
      if (sound === "slam") wardenSfx.play("wardenImpact");
      if (sound === "valve") { machinerySfx.play("chain"); wardenSfx.play("wardenSteam"); }
      if (["roll","thud","smash"].includes(sound)) machinerySfx.play("clunk");
      if (["burst","smash"].includes(sound)) combatSfx.play("splash");
      if (sound === "rush") combatSfx.play("dodge");
      if (sound === "return") { combatSfx.play("heavy"); rumble.play("hit"); freeze = Math.max(freeze,.05); }
      if (sound === "stumble") { combatSfx.play("broke"); rumble.play("kill"); freeze = Math.max(freeze,.11); }
      const jolt = { roar:.3, slam:.26, smash:.3, thud:.16, stumble:.14 }[sound];
      if (jolt) renderer.shake(jolt);
      continue;
    }
    if (ev.type === "inn") {
      const { sound } = ev;
      if (["bell","knock"].includes(sound)) innSfx.play(sound);
      if (["bar","turn","wave"].includes(sound)) machinerySfx.play("chain");
      if (["clunk","lost","bar"].includes(sound)) machinerySfx.play("clunk");
      if (["secret","lamp"].includes(sound)) combatSfx.play("heal");
      const jolt = { bar:.14, clunk:.12, lost:.06 }[sound];
      if (jolt) renderer.shake(jolt);
      continue;
    }
    if (ev.type === "knock") { knockSfx?.play(ev.tone); rumble.play("hit"); continue; }
    if (ev.type === "cask") {
      if (ev.sound === "splash" || ev.sound === "smash") combatSfx.play("splash");
      if (["thump","smash","knock"].includes(ev.sound)) machinerySfx.play("clunk");
      else if (["plate","shut"].includes(ev.sound)) machinerySfx.play("chain");
      if (ev.sound === "smash") { renderer.shake(.2); rumble.play("hit"); }
      continue;
    }
    if(ev.type==="spring") {combatSfx.play("heal");continue;}
    if (ev.type === "mechanism") {
      if (ev.sound==="barrel" || ev.sound==="coin" || ev.sound==="gate") {itemSfx.play(ev.sound); if(ev.message)hud.say(ev.message,ev.ms??2200);continue;}
      if (ev.message) hud.say(ev.message,ev.ms ?? 2200);
      if (ev.sound === "bell") innSfx?.play("bell");
      if (ev.quiet) continue;
      if(room.plan?.wild && ev.message.startsWith("Echo Custodian")) stage.sound("echo");
      else if(room.plan?.wild && ev.message==="Plate latched") stage.sound("slide");
      else sfx.play("select");
      continue;
    }
    fieldGuide.event(ev);
    if (ev.type === "swing") { rumble.play(ev.splash ? "splash" : ev.ranged ? "spill" : "swing"); continue; }
    if (ev.type === "hit") { // several targets in one tick: one splash, one freeze
      if (!hitHeard) { rumble.play(ev.kill ? "kill" : "hit"); }
      hitHeard = true; freeze = Math.max(freeze, ev.kill ? 0.085 : 0.05); // a light hitstop: the world holds still for a few frames
      if (ev.kill) renderer.shake(0.08);
      continue;
    }
    if (ev.type === "hurt") { renderer.shake(0.16); rumble.play("hurt"); continue; } // Jim was hit
    if (ev.type === "block") { rumble.play(ev.broke ? "broke" : "block"); renderer.shake(ev.broke ? 0.2 : 0.06); freeze = Math.max(freeze, ev.broke ? 0.1 : 0.05); if (ev.broke) hud.say("GUARD BROKEN", 1200); continue; }
    if (ev.type === "dry") { flash(ev.what === "splash" ? `${fighter?.skill || "Foam Splash"} needs ${ATTACKS.splash.cost} drink charges. Brew (${padMode ? caption("LT") : "R"}) or find a refill` : "Empty mug"); continue; }
    if (ev.type === "dodge") { rumble.play("dodge"); continue; }
    if (ev.type === "wave") { hud.say(`Wave ${ev.n} / ${ev.total}`); continue; }
    if (ev.type === "backpack_full") { hud.say(BACKPACK_FULL_MESSAGE, 2600); continue; }
    if (ev.type === "reclaim") {
      itemSfx.play("pickup");
      flash("Recovered " + itemDef(ev.kind).name + " ×" + ev.qty);
      saveNow();
      continue;
    }
    if (ev.type === "provision") {
      story.apply({ [ev.id + "_x"]: ev.x, [ev.id + "_y"]: ev.y });
      continue;
    }
    if (ev.type !== "pickup") continue;
    itemSfx.play(ev.kind==="coin"?"coin":"pickup");
    if (!ev.drop) story.apply({ ["got_" + ev.id]: true });
    flash(PICKUP_TEXT[ev.kind] || (PICKUP_ITEMS[ev.kind] ? `Picked up: ${itemDef(PICKUP_ITEMS[ev.kind]).name}` : "Picked up"));
  }
  const tap = Number(story.get("tap_refill")) || 0;
  if (tap !== lastTap) { lastTap = tap; loadout.fill = capacity(loadout); flash("The mug is full"); }
  const tier = Number(story.get("mug_tier")) || 1;
  if (tier !== lastTier) {
    const changed = setMugTier(loadout, tier);
    if (!sandbox && tier < lastTier) story.apply({ mug_tier:lastTier });
    else lastTier = tier;
    if (changed) flash(`New mug: ${mugDef(loadout.mug).name}`);
  }
  syncInventory();
  firstFight.events(events);
  if (fifth && events.length) company.firstVictory(events);
}
// Things the story hands over (a conversation's effects, the Combat Test's starter kit, an old save's counters) reach the backpack here:
// the hops / water story counters move in as room allows (the rest wait), and a key-item flag adds its key item once, with a toast.
let fullToldAt = 0;
function syncInventory() {
  const inv = state.player.inventory;
  for (const [counter, itemId] of Object.entries(COUNTER_ITEMS)) {
    const want = Math.floor(Number(story.get(counter)) || 0);
    if (want < 1) continue;
    const n = Math.min(want, roomFor(inv, itemId));
    if (n > 0 && addItem(inv, itemId, n).ok) story.apply({ [counter]: { add: -n } });
    if (n < want && performance.now() - fullToldAt > 4000) { fullToldAt = performance.now(); hud.say(BACKPACK_FULL_MESSAGE, 2600); }
  }
  for (const [itemId, flag] of Object.entries(KEY_ITEM_RETIRE_FLAGS)) {
    if (story.get(flag) && hasKeyItem(inv, itemId)) inv.keyItems = inv.keyItems.filter((id) => id !== itemId);
  }
  for (const [flag, itemId] of Object.entries(KEY_ITEM_FLAGS)) {
    const retired = KEY_ITEM_RETIRE_FLAGS[itemId] && story.get(KEY_ITEM_RETIRE_FLAGS[itemId]);
    if (story.get(flag) && !retired && !hasKeyItem(inv, itemId) && addItem(inv, itemId).ok) hud.say(`Key item: ${itemDef(itemId).name}`, 2600);
  }
}

// ---- Leaving: fade to black, then reload (a room is built once per page load) -----------------------------
// Both room changes and "exit to main menu" go through here. While `leaving` nothing is saved by the
// page-hide hooks, so "exit without saving" really discards.
let leaving = false, daybreak=null;
const daylight=document.createElement("div");
daylight.style.cssText="position:absolute;inset:0;pointer-events:all;z-index:200;background:#100d1a;opacity:0";
const fadeEl = document.createElement("div");
fadeEl.id = "fade";
stageEl.append(fadeEl);
function consumeFade() {
  try {
    const ticket = sessionStorage.getItem("jim-fade");
    sessionStorage.removeItem("jim-fade");
    return ticket;
  } catch { return false; }
}
const arrival = consumeFade();
let travelInput = null;
let returnGuard = resume && arrival && arrival.startsWith("from:")
  ? returnDirection(room,state.player,arrival.slice(5)) : null;
if (arrival === "hoist:" + room.id && resume) {
  returnGuard = {axis:"moveY",sign:-1};
  state.player.facing = { x: 0, y: 1 };
  state.player.aim = { ...state.player.facing };
  const landing = document.createElement("div");
  landing.id = "landing";
  landing.setAttribute("role", "status");
  landing.textContent = "Old hoist · " + places[room.id] + " · North landing";
  stageEl.append(landing);
  setTimeout(() => landing.remove(), 3200);
}
if (arrival) { // we arrived through a fade-out: fade back in
  fadeEl.className = "on instant";
  requestAnimationFrame(() => requestAnimationFrame(() => { fadeEl.className = ""; }));
}
function leave(url, stayFaded, to) {
  if (leaving) return;
  leaving = true;
  speech.stop();cultistScore?.stop();cultistBarks?.stop();
  if (to?.hoist) fadeEl.textContent = "Old hoist · " + to.hoist + " to " + places[to.room];
  if (stayFaded) {
    const back = to && returnDirection(registry[to.room],to,room.id);
    const held = back && travelInput?.[back.axis] * back.sign > 0;
    const ticket = to?.hoist ? "hoist:" + to.room : held ? "from:" + room.id : "1";
    try { sessionStorage.setItem("jim-fade", ticket); } catch { /* optional effect */ }
  }
  fadeEl.classList.add("on");
  setTimeout(() => window.replaceRoom(url), to?.hoist ? 850 : 320);
}
function goToRoom(to) {
  if (leaving) return;
  const destination = registry[to.room];
  if (!destination) {
    console.error("Unknown room destination", room.id, to.room);
    flash("That area is unavailable.");
    return;
  }
  if (adventure && !saves.read()) {
    flash("Save changed or unavailable. Check your slot on the title screen.", 4500);
    return;
  }
  // Apply destination effects only to the outgoing save. Failed writes leave the current room intact.
  const nextStory = createStory();
  nextStory.load(story.toJSON());
  if (to.set) nextStory.apply(to.set);
  if (fifth && to.room==="dry_tap") nextStory.apply({t5_visit:{add:1}});
  if (storyRun) recordVisit(nextStory, to.room);
  const enemies = checkpointBattle(state,nextStory,destination);
  const save = makeTransitionSave(state, nextStory, to);
  save.enemies = enemies;
  // Only the Dev stories save room arrivals to durable storage.
  if (!session.writeArrival(save, devStory || roads ? saves : null)) {
    flash("Could not save. Check browser storage and try entering again.");
    return;
  }
  // Play the threshold chord while the departing frame still has an
  // unlocked audio context. A new frame may need another user gesture.
  if (to.set?.wild_crossed) stage.sound("join");
  leave(campaignUrl("skiptitle=1&playing=1"+(smash ? "&seed="+smashSeed+"&fighter="+fighter.id : "")), true, to);
}

// Walk-in zones: a conversation and/or a move to another room (see room data). A zone with `when`
// only works while that story condition holds. Each zone fires once per visit to it.
const inside = new Set();
const thresholds = room.scenes && [...(room.exits || []), ...room.scenes];
let remarkStorage;
try { remarkStorage = window.sessionStorage; } catch { /* optional */ }
const passageLine = passageRemarks(room, createLockLines(remarkStorage));
function lockedDoorHint(target, hint) {
  // Keep the specific quest hint available without overwriting Jim mid-line.
  if (!hud.speaking) passageLine.retry(target);
  hud.journalNotice(hint, 3000);
}
function updatePassageLine() {
  const p = state.player;
  const busy = pausedForUI() || practice || company?.active || p.defeated || p.attack || p.dodge ||
    shoot.active || state.projectiles.length || state.hazards.some(h => Math.hypot(h.x-p.x,h.y-p.y) < 6) ||
    state.enemies.some(e => e.hp > 0 && !e.disabled && (e.mode === "attack" ||
      (e.mode === "chase" && Math.hypot(e.x-p.x,e.y-p.y) < 10)));
  const line = passageLine(state,story,busy || hud.speaking);
  if (busy || !passageLine.active()) hud.dismissRemark();
  if (line) hud.say((fighter?.name || "Jim")+" · " + line, Math.max(2800, line.length * 55), true);
}
let pendingExit = null; // a zone whose dialogue is playing; its `to` / `summary` happens when it ends
function finishExit(z) {
  if (z.to) goToRoom(z.to);
  else if (z.summary === "combat") openCombatSummary();
  else if (z.summary) openSummary();
}
function checkZones() {
  if (fifth && state.t5Release) return;
  if (pendingExit && !dialogue.isOpen) { const z = pendingExit; pendingExit = null; finishExit(z); }
  for (const z of thresholds || room.exits || []) {
    if (!inZone(state.player, z)) { inside.delete(z.id); continue; }
    if (inside.has(z.id) || dialogue.isOpen || pendingExit || leaving || state.player.defeated) continue;
    if (!passageOpen(z,story) || (fifth && !rivals.safe(state))) continue;
    if (z.dialogue) {
      if (!dialogue.open(z.dialogue)) continue;
      inside.add(z.id);
      if (z.to || z.summary) pendingExit = z;
    } else { inside.add(z.id); finishExit(z); }
  }
}

// ---- Menus: the title screen (before play) and the in-game menu (M) ---------------------
// Until something is chosen on the title the world is paused and nothing is saved (a stray close
// must not wipe a save). Both menus share one view style and one key handler.
let pauseOpen = false;
let hintTimer;
function flash(text, ms = 2500) {
  clearTimeout(hintTimer);
  hint.textContent = text;
  hintTimer = setTimeout(() => { hint.textContent = ""; }, ms);
}

function getOptions() {
  return { tips:!!tips?.enabled, compass: compass?.enabled, compassGuidance: duelStory || routed || pilot, ...(canShowCombatOutlines && {hitboxes:showCombatOutlines}), music: !music.muted, musicVolume:music.volume, effectsVolume:effectsLevel.value, fullscreen: !!fsDoc.fullscreenElement, display: renderer.displayMode, vibration: rumble.enabled };
}
function adjustVolume(id, value) {
  if(id==="music-volume") music.setVolume(value);
  else if(id==="effects-volume") {
    effectsLevel.set(value);
    for (const player of [sfx,combatSfx,itemSfx,wardenSfx,machinerySfx,innSfx,arcSfx]) player?.refreshVolume();
    speech.refreshVolume();
  }
}
function toggleOption(action) {
  if (action === "tips") {
    tips.set(!tips.enabled);
    if(tips.enabled && story.get("smash_skip_tips"))story.apply({smash_skip_tips:false});
  }
  else if (action === "compass") compass?.toggle();
  else if (action === "music") music.toggleMute();
  else if (action === "fullscreen") toggleFullscreen();
  else if (action === "display") { renderer.toggleDisplayMode(); invalidateMenuFrame(); }
  else if (action === "vibration" && rumble.toggle()) rumble.play("hurt");
}
const chapterFixtures = started ? {} : await loadChapters();
const sixthFixtures = started ? {} : await loadSixth();
const fifthFixtures = started ? {} : await loadFifth();
const rewrittenFixtures = started ? {} : await loadRewritten();
const mainMenu = createTitleMenu({
  campaigns: chapterRun ? [] : listSaves(CAMPAIGNS), slotCampaign: "adventure", getOptions,
  test4Chapters: verifiedChapterList(chapterFixtures), test5Chapters: verifiedChapterList(fifthFixtures), test6Chapters: verifiedChapterList(sixthFixtures), rewrittenChapters: verifiedChapterList(rewrittenFixtures)
});
let titleMenu = mainMenu;
const titleView = createTitleView(stageEl, { onScroll: () => sfx.play("move"), id: "title", onAdjust:adjustVolume, onPick: (i) => { sfx.play("menuselect"); titleAction(titleMenu.pick(i)); }, onHover: (i) => { if (titleMenu.view().selected !== i) { titleMenu.select(i); sfx.play("menumove"); } } });
function warnUnreadable() {
  hint.style.zIndex = "50";
  flash("Cannot resume this save. Progress left untouched.", 4200);
}
if (blockedContinue && params.has("skiptitle")) {
  syncShell("");
  warnUnreadable();
}
let preview = null;
const introMode=introductionMode(storyEdition,room.id,chapterRun?.id);
const introView=introMode ? introductionView(interact,introMode==="preview" ? exitToTitle : null,campaign.id==="test7",rivals?.panel) : null;
const lastStandVideo=duelStory ? await import("./render/lastStandVideo.js?v=audio-levels1") : null;
const openLastStand=lastStandVideo?.openLastStand;
lastStandVideo?.prepareLastStand().catch(()=>{});
const cultistView=duelStory ? (await import("./render/cultistPanels.js?v=reveal2")).cultistPanels(stageEl,interact,speech,crossing.shots,room.conversations,(scene,i)=>{if(scene==="cultist_escape"&&i===2)arcSfx?.play("panelArc");}) : null;
function titleAction(action) {
  if (leaving) return;
  if(action==="controller"){preview=controllerTest(gamepad,()=>{preview=null;});return;}
  if(introId(action)) action="chapter:test6:"+action;
  if(action==="realmStudy"){
    const ticket=preview={input(code){if(["Escape","b","back"].includes(code))preview=null;}};
    import("./render/expanseStudy.js").then(({openStudy})=>{
      if(preview===ticket)preview=openStudy(()=>{preview=null;},()=>travelInput);
    }).catch(()=>{if(preview===ticket){preview=null;flash("Could not load realm study",3000);}});
    return;
  }
  if(action==="isoReveal"){
    const ticket=preview={input(code){if(["Escape","b","back"].includes(code))preview=null;}};
    import("./render/isoReveal.js?v=arch1").then(({openCrossing})=>{
      if(preview===ticket)preview=openCrossing(()=>{preview=null;},()=>travelInput,music,combatSfx.volume);
    }).catch(()=>{if(preview===ticket){preview=null;flash("Could not load crossing",3000);}});
    return;
  }
  if(action==="powerReveal"){
    sfx.play("campaignstart");leave(location.pathname+"?campaign=first-cultist-story&newgame=1",true);return;
  }
  if(action==="powerRevealOriginal"){
    preview=openDrink(()=>{preview=null;},powerReveal,revealAudio(music,combatSfx.volume));
    return;
  }
  if(action==="betrayal"){
    preview=openBetrayal(()=>{preview=null;},music,speech);
    return;
  }
  if(action==="drink"||action==="stranger"||action==="originalMotion"){
    preview = openDrink(()=>{preview=null;},action==="stranger"?strangerScene:action==="originalMotion"?originalScene:undefined);
    return;
  }
  if (action?.startsWith("chapter:")) {
    const [,target,id] = action.split(":");
    const run = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
    const url = chapterLaunchUrl(location.pathname, target==="rewritten" ? rewrittenFixtures : introId(id) ? introductionStarts(sixthFixtures) : ["test6","test7"].includes(target) ? sixthFixtures : target === "test5" ? fifthFixtures : chapterFixtures, id, run, target);
    if (url) { sfx.play("campaignstart"); leave(url, true); }
    return;
  }
  if (action === "taste") {
    leave(location.pathname + "?campaign=test3&slice=taste&skiptitle=1",true);
    return;
  }
  if (action === "title") { titleMenu = mainMenu; return; }
  if (action === "slots") {
    titleMenu = createSlotMenu({
      currentEdition: true,
      freshSave: () => newAdventureSave(propDefs),
      input: () => titleView.playerName
    });
    return;
  }
  const [verb, id, bank] = String(action).split(":");
  if (verb === "slot") {
    sfx.play("campaignstart");
    leave(location.pathname + "?campaign=adventure" + adventureQuery({id, currentEdition: bank === "v3"}) + "&skiptitle=1", true);
    return;
  }
  if (verb === "erase" || verb === "continue" || verb === "new") {
    if (blockedContinue && id === campaign.id && verb !== "erase") return warnUnreadable();
    sfx.play("campaignstart");
    // Even a same-campaign Continue must pass through the C01 decode barrier.
    const needsBoot = fifth && rivals.needsC01(["test7","rewritten"].includes(id)?"test6":id,room,story);
    if (!needsBoot && verb !== "erase" && id === campaign.id && !campaign.sessionOnly && !tasting && !chapterRun) {
      started = true;
      beginSession();
      titleView.hide();
      startGameMusic();
      saveNow();
      if ((devStory || town) && saves && !loaded) manualSave();
    } else {
      const extra = verb === "continue" ? "skiptitle=1" : "newgame=1";
      leave(`${location.pathname}?campaign=${id}&${extra}`, true);
    }
  }
  else toggleOption(action);
}

const partyRoster = () => [
  `${fighter?.name || "Jim"} · ${state.player.hp}/${state.player.maxHp} hearts`,
  ...partyCast.filter(n => state.party?.some(c => c.id === n.id)).map(n => n.name)
];
const pauseMenu = createPauseMenu({ allowed, getOptions, party: partyRoster, defeatRetry: midgame ? "Retry Wave" : "Retry Room", sessionOnly: !!chapterRun || tasting || campaign.sessionOnly, smash, retry:stress ? "Restart Test" : midgame ? "Restart Trial" : smash ? "New Dungeon" : room.plan?.keep ? "Restart Blackthorn Keep" : room.guild ? "Restart Guild" : cellarTest ? "Restart Root Cellar V2" : room.dungeon?.id === "dungeon-2-0" ? "Restart Dungeon2.0" : room.dungeon?.id === "long_way_down" ? "Restart Claude Dungeon 2" : room.house && !fifth ? "Restart Claude Dungeon 3" : dungeonTemplate && room.plan && !room.plan.wild ? "Restart Underworks" : dungeonTemplate ? "Restart Template" : shootTest ? "Reset " + room.name : combatPilot, panel: sandbox ? labPanel(state,story) : null });
const pauseView = createTitleView(stageEl, { onScroll: () => sfx.play("move"), id: "pause", onAdjust:adjustVolume, onPick: (i) => { sfx.play("menuselect"); pauseAction(pauseMenu.pick(i)); }, onHover: (i) => { if (pauseMenu.view().selected !== i) { pauseMenu.select(i); sfx.play("menumove"); } } });
function manualSave() {
  if (!saves) return "Temporary session · Saving disabled";
  const save = makeSave(state, story) || session.read()?.save;
  if (!save) return "Can't save while defeated";
  if (!saves.write(save) && !saves.isCurrent(save)) return "Save failed. Check browser storage.";
  session.write(save, music.introTime);
  lastStoryVersion = story.version; sinceSave = 0;
  return "Game saved";
}
function exitToTitle() {
  session.clear();
  syncShell("");
  leave(devStory && !tasting && !chapterRun ? campaignUrl("returnToTitle=1") : location.pathname + "?returnToTitle=1", false);
}
function openPause() {
  if(daybreak) return;
  clearActions();
  if (!started || pauseOpen || leaving || dialogue.isOpen) return;
  if (journal.open) journal.toggle();
  pauseMenu.open(); pauseOpen = true;
}
function closePause() { pauseOpen = false; pauseView.hide(); }
// ---- The backpack (I or RS; also available from the pause menu) ------------------------------------------------------------------------
// The screen pauses the world like the other menus. Logic: ui/inventoryMenu.js; rules: sim/inventory.js; items / recipes: data/.
let market = null, discardShown = false, invOpen = false, invDrawn = "", guidedStep = "";
const invCtx = {
  round:!!round, rivals:!!rivals,
  supplyTips: rivals?.supplyTips,
  release: (stack, action) => releaseStack(state, stack, action),
  heal: amount => {
    const p = state.player;
    const restored = Math.min(amount, p.maxHp - p.hp);
    p.hp += restored;
    return restored;
  },
  flagOn: (f) => !!story.get(f), level: () => Number(story.get("level")) || 0, // no level system yet: recipes that need a level stay locked
  mugFull: () => loadout.fill >= capacity(loadout), topUp: (n) => topUp(loadout, n),
  equippedMug: () => loadout.mug, mugName: (id) => mugDef(id).name,
  ownsWeapon: id => loadout.ownedWeapons.includes(id),
  weapons: () => vessels.filter(m => invCtx.ownsWeapon(m.id)),
  selectWeapon(id) {
    if (!equipWeapon(loadout,id)) return false;
    if (story.get("co_fittings")) story.apply({ co_decanter:id === "hopglass_decanter" });
    state.player.guard = Math.min(state.player.guard,guardCapacity(state.player));
    return true;
  },
  equipMug(id) {
    const tier = mugDef(id).tier;
    lastTier = Math.max(lastTier,tier);
    story.apply({ mug_tier:lastTier, co_decanter:false });
    if (id === "pewter_stein") story.apply({ co_fittings:true });
    setMugTier(loadout,tier,id === "pewter_stein");
    state.player.guard = Math.min(state.player.guard,guardCapacity(state.player));
  }
};
const invMenu = createInventoryMenu(state.player.inventory, invCtx);
function invSound(r) {
  if (r?.crafted === "pub_pretzel") {
    fieldGuide.action({ pack: true, crafted: r.crafted });
  }
  if (r?.used === "fresh_foam_refill") {
    fieldGuide.action({pack:true, picked:r.used, used:r.used, hasRefill:true});
    flash(fighter ? fighter.skill+" ready!" : "Foam replenished. Ready to splash!");
  }
  if (r?.restored) {
    fieldGuide.action({pack:invOpen, picked:r.used, used:r.used});
    combatSfx.play("heal");
    lessons.confirm(r.restored);
  } else if (["select", "craft", "use"].includes(r?.sound)) sfx.play("select");
  if (r?.changed) saveNow();
}
function packHelp(kind) {
  if (!allowed("Journal")) return;
  journal.help(kind === "craft" ? ["craft"] : ["health", "pack"]);
}
function changeVessel() {
  if (!invOpen || journal.open || market || invMenu.managing || invMenu.choosing) return;
  const next = otherVessel(loadout);
  if (!next || !invCtx.selectWeapon(next.id)) return;
  if (invMenu.weaponsOpen) invMenu.focusEquipped();
  else invMenu.reset();
  invSound({ changed:true, sound:"select" });
}
const invView = createInventoryView(stageEl, {
  onMarket: action => market?.select(action),
  onKeys: i => { if (invOpen && !market && !journal.open) invSound(i == null ? invMenu.openKeys() : invMenu.inspectKey(i)); },
  onStack: action => { if (invOpen) invSound(invMenu.stackAction(action)); },
  onSwap: changeVessel,
  onWeapons: id => {
    if (invOpen && !market && !journal.open) invSound(id ? invMenu.selectWeapon(id) : invMenu.openWeapons());
  },
  onClickSlot: i => { if (invOpen) invSound(invMenu.clickSlot(i)); },
  onClickChoice: i => { if (invOpen) invSound(invMenu.clickChoice(i)); },
  onHelp: packHelp, onCancel: () => invMenu.cancel(), onClose: closeInventory
});
function resumeLesson(){
  if (firstFight.resume(keyboard.getIntent().block || !!travelInput?.block)==="heal"){
    openInventory();
    const slot=state.player.inventory.backpack.findIndex(s=>s?.itemId==="pub_pretzel");
    if(slot>=0)invMenu.setCursor(slot);
  }
  clearActions();
}
function openInventory() {
  if (!allowed("Backpack")) return;
  clearActions();
  if (!started || pauseOpen || leaving || company?.revealing || dialogue.isOpen || state.player.defeated || invOpen) return;
  if (journal.open) journal.toggle();
  fieldGuide.discover({ pack: true });
  discardShown = false; invMenu.reset(); invOpen = true; invDrawn = ""; sfx.play("select");
}
function closeInventory() { if (!invOpen) return; invOpen = false; market = null; invView.hide(); sfx.play("move"); }
// Keys while the backpack is open. True if the key was used.
function invInput(code) {
  if (invMenu.keysOpen && ["KeyG","Delete","KeyH","KeyC","KeyV"].includes(code)) return true;
  if (code === "Tab" && !invMenu.managing && !invMenu.choosing && !invMenu.weaponsOpen && !invMenu.keysOpen && invMenu.picked === null) {
    invSound(invMenu.openKeys());
    return true;
  }
  if (code === "KeyG") { invSound(invMenu.stackAction("open")); return true; }
  if (code === "Delete") {
    // Ignore simultaneous A + Y until the warning has actually been drawn.
    if (discardShown) invSound(invMenu.stackAction("destroy"));
    return true;
  }
  if (invMenu.weaponsOpen && ["KeyH","KeyC"].includes(code)) return true;
  if (invMenu.managing && ["KeyH", "KeyC", "KeyV"].includes(code)) return true;
  if (code === "KeyV") { changeVessel(); return true; }
  if (code === "KeyH" || code === "KeyC") { packHelp(code === "KeyH" ? "pack" : "craft"); return true; }
  if (code === "ArrowLeft") invMenu.move(-1, 0); else if (code === "ArrowRight") invMenu.move(1, 0);
  else if (code === "ArrowUp") invMenu.move(0, -1); else if (code === "ArrowDown") invMenu.move(0, 1);
  else if (code === "Enter" || code === "KeyE" || code === "Space") invSound(invMenu.confirm());
  else if (code === "Escape" || code === "KeyI" || code === "Tab") { if (!invMenu.cancel()) closeInventory(); }
  else return false;
  return true;
}
function drawInventory() {
  if (market) {
    const v = { market:market.view() };
    const sig = JSON.stringify([v,device]);
    if (sig !== invDrawn) { invDrawn = sig; invView.show(v, null, null, device==="touch"?"mouse":device); }
    return;
  }
  const v = invMenu.view();
  discardShown = invMenu.warning;
  const liquid = DRINKS.find(d => d.id === loadout.drink) || DRINKS[0];
  const header = {
    weapon: mugDef(loadout.mug).name, weaponIcon: iconCell(MUG_ICON_FOR, loadout.mug),
    drink: liquid.name, drinkIcon: iconCell(DRINK_ICON_FOR, liquid.id),
    fill: `${loadout.fill}/${capacity(loadout)}`,
    effect: loadout.fill ? liquid.summary : "Dry · Half melee damage, no drink effect"
  };
  if (hasEconomy) header.coins = balance(story);
  if (!v.choice) header.alternate = otherVessel(loadout)?.name;
  const keys = device==="touch" ? "Tap twice to use · Tap a blue partner to craft" : device === "mouse" ? "Click twice to use · Blue partner to craft" : padMode ? caption("D-pad: move  \u00b7  A: pick / combine / use  \u00b7  B: back") : "Arrows · Enter to pick, craft or use · Esc back";
  const sig = JSON.stringify([v, header, keys, device]);
  if (sig !== invDrawn) { invDrawn = sig; invView.show(v, header, keys, device==="touch"?"mouse":device); }
}
function pauseAction(action) {
  if (sandbox && action === "erase-lab") {
    session.clear();
    leave(campaignUrl("newgame=1"),true);
  } else if (sandbox && action === "reset") {
    goToRoom(chamberReset(room));
  } else if (stress && action === "retry") {
    restartStress(room.midgame.count);
  } else if (midgame && action === "retry") {
    if (state.player.defeated) {
      if (duel || expanse) {crossing.retry(state);cultistBarks?.reset();}
      else retryWave(state);
      midgameRetries++; closePause(); state.events.length = 0; hud.say("Again!", 1500);
    }
    else { session.clear(); leave(campaignUrl("newgame=1"),true); }
  } else if (action === "hitboxes" && canShowCombatOutlines) showCombatOutlines = !showCombatOutlines;
  else if (action === "resume") closePause();
  else if (action === "tutorials") journal.help();
  else if (action === "inventory") { closePause(); openInventory(); }
  else if (action === "save") pauseMenu.setNotice(manualSave());
  else if (action === "save-exit") {
    const message = manualSave();
    if (message !== "Game saved") pauseMenu.setNotice(message);
    else exitToTitle();
  }
  else if ((dungeonTemplate || shootTest) && action === "retry" && !(room.localDefeatRetry && state.player.defeated)) { leave(campaignUrl("newgame=1"),true); }
  else if (action==="retry" && smash) {
    const to=retreat(state,registry,story);
    resumeTrail(story,to);
    state.retryPoint=to;
    respawn(state);
    state.player.invuln=120;
    state.events.length=0;
    closePause();
    if(to.room!==room.id)goToRoom(to);
    else {saveNow();hud.say("Back in "+to.label,1500);}
  }
  else if (action === "retry") { respawn(state); closePause(); state.events.length = 0; hud.say("Round two!", 1500); } // the room resets: enemies, waves, hazards
  else if (action === "exit") exitToTitle();
  else toggleOption(action);
}
function openCombatSummary() {
  saveNow();
  const left = Math.max(0, state.player.hp);
  pauseMenu.openSummary([
    "Waves beaten: all of them",
    `Hearts left: ${left} of ${state.player.maxHp}`,
    `Mug: ${mugDef(loadout.mug).name}   Drink left: ${loadout.fill} of ${capacity(loadout)}`,
    `Hops: ${resources().hops}   Water: ${resources().water}`
  ], "Dungeon Cleared");
  pauseOpen = true;
}
function openSummary() {
  saveNow();
  const done = quests.filter((q) => story.matches(q.done)).length;
  pauseMenu.openSummary([
    `Quests completed: ${done} of ${quests.length}`,
    `Discoveries: ${Number(story.get("discoveries")) || 0} of 3`,
    `Mug: ${mugDef(loadout.mug).name}   Hops: ${resources().hops}   Water: ${resources().water}`,
    "The Brewery of Doom awaits... next update."
  ]);
  pauseOpen = true;
}
// One handler for whichever menu is showing. Returns true if the key was a menu key.
function menuKey(code, menu, act, escape) {
  const v=menu.view(), before=v.selected, slider=v.sliders?.[before];
  if (slider && (code==="ArrowLeft" || code==="ArrowRight")) {
    adjustVolume(slider.id, Math.round(Math.max(0, Math.min(1,slider.value+(code==="ArrowLeft"?-.05:.05)))*100)/100);
    return true;
  }
  if (code === "ArrowUp") { menu.move(-1); if (menu.view().selected !== before) sfx.play("menumove"); }
  else if (code === "ArrowDown") { menu.move(1); if (menu.view().selected !== before) sfx.play("menumove"); }
  else if (code === "Escape" || code === "Backspace") { sfx.play("menumove"); escape(); }
  else if (code === "KeyE" || code === "Space" || code === "Enter") { sfx.play("menuselect"); act(); }
  else return false;
  return true;
}
// Title or pause menu input by key code (keyboard and gamepad share it). True if it was a menu key.
function menuInput(code) {
  if(preview){preview.input(code);return true;}
  if (leaving) return true;
  // A long text screen (Controls): Up / Down scroll it, so the Back button never hides lines.
  const dir = code === "ArrowUp" ? -1 : code === "ArrowDown" ? 1 : 0;
  if (dir && (!started || pauseOpen)) {
    const menu = started ? pauseMenu : titleMenu, v = menu.view();
    if (v.scroll) { (started ? pauseView : titleView).scrollText(dir); return true; }
  }
  if (!started) return menuKey(code, titleMenu, () => titleAction(titleMenu.pick()), () => titleAction(titleMenu.back()));
  if (pauseOpen) {
    const screen = pauseMenu.view().screen, screenIsMain = screen === "main" || screen === "summary";
    const defeated = screen === "defeat"; // Retry or Exit has to be chosen: Esc / M do nothing here
    return menuKey(code, pauseMenu, () => pauseAction(pauseMenu.pick()), () => (defeated ? null : screenIsMain ? closePause() : pauseMenu.back()))
      || (code === "KeyM" && !defeated && (screen === "confirm-exit" ? pauseMenu.back() : closePause(), true));
  }
  return false;
}
const actions = createActionInput();
const shoot = createRangedAim();
const aimMark = document.getElementById("shoot-aim-marker");
const shootControls = document.getElementById("shoot-controls");
const shootFire = shootControls.querySelector("[data-fire]");
const shootMove = document.getElementById("shoot-move");
const touchMove = {moveX:0,moveY:0};
let touchStick = null, finger = null;
const shootFacing = () => state.player.facing;
const canShoot = () => allowed("ranged") && !pausedForUI() && !state.player.defeated;
function aimList(facing = shootFacing()) {
  const d = ATTACKS.spill.projectile;
  return aimCandidates(state.player, facing, state.enemies, activeColliders(state),
    blastTuning(room,mugDef(loadout.mug)).range, d.radius,{muzzle:d.muzzle});
}
const hasAimTarget = updatedGameplay && storyRun ? () => aimList().length > 0 : null;
function chooseAim(opts, id) { return opts.find(o => o.target.id === id) || opts[0]; }
function rotateAim(direction, vertical = false) {
  const opts = aimList();
  const option = chooseAim(opts,shoot.selected);
  if (option) shoot.select((vertical ? stepVerticalAim : cycleAim)(opts,option.target.id,direction));
}
function releaseShot(source, direction) {
  if (!canShoot()) { shoot.cancel(source); return; }
  const shot = shoot.finish(source,performance.now());
  if (!shot) return;
  const f = shootFacing();
  const length = Math.hypot(direction.moveX || 0,direction.moveY || 0);
  const tapFacing = length ? {x:direction.moveX/length,y:direction.moveY/length} : f;
  const shotDirection = shot.aimed ? chooseAim(aimList(),shot.selected)?.direction || f
    : aimList(tapFacing)[0]?.direction || tapFacing;
  actions.press("ranged",{}, { shotDirection });
}
{

  shootFire.addEventListener("pointerdown", e => {
    if (finger !== null || e.button !== 0 || !canShoot()) return;
    e.preventDefault(); finger = e.pointerId;
    shootFire.setPointerCapture(finger);
    music.unlock();
    shoot.begin("touch",performance.now());
  });
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) shootFire.addEventListener(type,e => {
    if (finger !== e.pointerId) return;
    finger = null;
    if (type === "pointerup") releaseShot("touch",touchMove);
    else shoot.cancel("touch");
  });
  function moveTouch(e) {
    const r = shootMove.getBoundingClientRect(), x = e.clientX-(r.left+r.width/2), y = e.clientY-(r.top+r.height/2);
    const radius = Math.hypot(x,y), edge = radius*Math.sin(Math.PI/8);
    touchMove.moveX = radius > 8 && Math.abs(x) > edge ? Math.sign(x) : 0;
    touchMove.moveY = radius > 8 && Math.abs(y) > edge ? Math.sign(y) : 0;
    shootMove.style.setProperty("--dx",touchMove.moveX*52+"%");
    shootMove.style.setProperty("--dy",touchMove.moveY*52+"%");
  }
  shootMove.addEventListener("pointerdown",e=>{
    if (touchStick !== null || e.button !== 0 || pausedForUI()) return;
    e.preventDefault(); touchStick=e.pointerId; shootMove.setPointerCapture(touchStick); moveTouch(e);
  });
  shootMove.addEventListener("pointermove",e=>{ if (e.pointerId === touchStick) moveTouch(e); });
  for (const type of ["pointerup","pointercancel","lostpointercapture"]) shootMove.addEventListener(type,e=>{
    if (e.pointerId !== touchStick) return;
    shootMove.style.removeProperty("--dx");shootMove.style.removeProperty("--dy");
    touchStick=null; touchMove.moveX=touchMove.moveY=0;
  });
  for (const button of shootControls.querySelectorAll("[data-turn]")) button.addEventListener("pointerdown",e=>{
    if (!canShoot()) return;
    e.preventDefault();
    const direction = Number(button.dataset.turn);
    if (shoot.isAiming(performance.now())) rotateAim(direction);
    else {
      const f = shootFacing(), turned={x:-f.y*direction,y:f.x*direction};
      state.player.aim = turned;
      state.player.facing = {...turned};
    }
  });
}
// Don't carry the fighter confirmation into the host conversation.
if(smash && newGame){
  gamepad.poll(0);
  if(gamepad.connected && !touchScreen.matches)setInputMode(true);
}
let smashIntro = null, nextTipAt = 0;
let openingPending = smash && newGame;
function showSmashCard(topic){
  smashIntro = createSmashIntro(stageEl,fighter,room.plan.job,padMode,topic,tips,ids=>{
    for(const id of ids)tips.learn(lessonKey(id,fighter));
  },()=>{
    story.apply({smash_skip_tips:true});
    saveNow();
  });
}
if(smash && newGame && tips.enabled===null)showSmashCard("ask");
function checkSmashTips(){
  if(pausedForUI() || state.player.defeated)return;
  // Only at spawn, before the host. No lessons interrupt a resumed run.
  if(openingPending){
    openingPending=false;
    if(tips.enabled){
      const guide=landingGuide(story,tips,fighter);
      if(guide.length){clearActions();showSmashCard(guide);return;}
    }
  }
  if(!tips.enabled || story.get("smash_skip_tips") || state.tick<nextTipAt || shoot.active || hud.speaking || hud.showingNotice)return;
  const id=nextSmashTip(state,story,tips);
  if(id){
    hud.journalNotice(smashHint(id,padMode,device==="touch"),5000);
    story.apply({[tipFlag(id)]:true});
    nextTipAt=state.tick+720;
    saveNow();
  }
}
const menuOpen = () => smashIntro?.open || !started || pauseOpen || journal.open || invOpen || lessons.hasButtons;
const pausedForUI = () => (duelStory && !!crossing.pendingPresentation(state)) || (crossing && !!preview) || townShot?.active || firstFight.paused() || (fifth && company.active) || !!daybreak || company?.revealing || document.hidden || dialogue.isOpen || leaving || menuOpen();
const restartStress = n => leave(campaignUrl("newgame=1&count="+n),true);
const stressMeter = stress?.meter(stageEl,state,restartStress,renderer.setStressView);
const midgameHud = midgame && !stress && !crossing && createMidgameHud(stageEl, room.midgame);
const castSkill = id => { if (!pausedForUI() && !state.player.defeated) requestSkill(state, id); };
const touchControls=createTouch({stick:shootMove,cluster:shootControls,intent:touchMove,
  extra: midgame && !crossing ? SKILLS.map(id=>({id,label:room.midgame.abilities[id].name,ready:()=>unlocked(state,id),press:()=>castSkill(id)})) : [],
  allowed:id=>id==="Drink"&&!room.ireland?DRINKS.some(d=>d.id!=="lager"&&drinkUnlocked(d.id)):allowed(id),
  blocked:pausedForUI,command:padPress,skill:fighter?.skill,cancel:clearTouch,
  press(action){
    if(action==="dodge"&&!dialogueInput.allowWorldPress(true))return;
    shoot.cancel();actions.press(action,touchMove);
  }
});

function clearTouch() {
  finger=null;touchControls.clear();
  shoot.cancel("touch");
  touchMove.moveX=touchMove.moveY=0; touchStick=null;
}
function clearActions() {
  clearTouch();shoot.cancel();
  actions.clear();
  state.player.queuedAction = null;
  if (room.eightWayTankard) state.player.tankardSteering = null;
}
const keyboard = createKeyboard(window, (action, direction) => {
  if (pausedForUI() || state.player.defeated) return;
  if (action === "dodge" && !dialogueInput.allowWorldPress(true)) return;
  if (!allowed(action)) return;
  if (action === "ranged") {
    shoot.begin("keys",performance.now());
    return;
  }
  if (shoot.active) shoot.cancel();
  actions.press(action, direction);
}, (direction, key) => {
  if (pausedForUI() || state.player.defeated) return;
  if (shoot.isAiming(performance.now())) {
    if (key === "ArrowLeft" || key === "ArrowRight") rotateAim(key === "ArrowLeft" ? -1 : 1);
    if (key === "ArrowUp" || key === "ArrowDown") rotateAim(key === "ArrowUp" ? -1 : 1,true);
  } else actions.move(direction);
}, (action, direction) => {
  if (action === "ranged") releaseShot("keys",direction);
});
window.addEventListener("blur", clearActions);

window.addEventListener("keydown", (e) => {
  if(daybreak || townShot?.moving) {e.preventDefault(); e.titleHandled=true; return;}
  if (e.repeat && !e.code.startsWith("Arrow")) { if (e.code === "Tab") e.preventDefault(); return; }
  // Fullscreen is available before gameplay starts. Name entry consumes its own text keys.
  if (e.code === "KeyF" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) {
    e.preventDefault();
    e.titleHandled = true;
    toggleFullscreen();
    return;
  }
  if (company?.revealing) {
    if (["KeyE", "Enter", "Escape", "Space"].includes(e.code)) company.skipReveal();
    e.titleHandled = true;
    e.preventDefault();
    return;
  }
  if (e.code === "KeyP" && !e.ctrlKey && !e.metaKey && !e.altKey && !pausedForUI() && !state.player.defeated) {
    const buttons = [...upperHud.querySelectorAll("#party li:not([hidden]) button")];
    buttons[(buttons.indexOf(document.activeElement) + 1) % buttons.length]?.focus();
    e.preventDefault();
    return;
  }
  if (document.activeElement?.closest("#party") && !pausedForUI()) {
    if (e.code === "Enter") { e.titleHandled = true; return; }
    document.activeElement.blur();
  }
  if (market) { e.preventDefault(); e.titleHandled = true; market.input(e.code); return; }
  if (journal.open) { journal.input(e.code); e.titleHandled = true; e.preventDefault(); return; }
  if (started && !pauseOpen && !dialogue.isOpen && e.code === "KeyK" && skipLesson()) { e.titleHandled = true; e.preventDefault(); return; }
  if (menuInput(e.code)) { e.titleHandled = true; e.preventDefault(); }
});

window.addEventListener("keydown", (e) => {
  if (!started || pauseOpen || e.titleHandled) return;
  if (e.repeat && !e.code.startsWith("Arrow")) return;
  if (invOpen) { // the backpack has the keyboard: M still opens the menu, everything else is its own
    if (e.code === "KeyM") { e.preventDefault(); closeInventory(); openPause(); return; }
    if (invInput(e.code)) e.preventDefault();
    return;
  }
  if (fifth && company.active && e.code==="Escape") {
    if (company.cancel()) dialogueInput.closed();
    e.preventDefault();return;
  }
  if (fifth && company.active && !dialogue.isOpen) return;
  if (round && e.code === "Escape" && dialogue.isOpen && !company?.active) {
    e.preventDefault();
    dialogue.close(); dialogueInput.closed(); releaseNpcFacing();
    return;
  }
  if(firstFight.paused() && !dialogue.isOpen && !["KeyM","F9"].includes(e.code)){
    e.preventDefault();
    if(["Enter","KeyE"].includes(e.code) || (e.code==="KeyI" && firstFight.supply==="heal"))resumeLesson();
    else if(e.code==="KeyR" && firstFight.supply==="refill"){ resumeLesson(); brew(); }
    return;
  }
  if (e.code === "KeyI" && !dialogue.isOpen && !state.player.defeated) { e.preventDefault(); openInventory(); return; }
  if (e.code === "KeyM") { e.preventDefault(); openPause(); return; }
  if (e.code === "F9") { e.preventDefault(); flash(manualSave()); return; } // quick save (F5 is the browser's reload)
  if (dialogue.choosing) { // a choice menu is showing: arrows move, 1-4 pick, E / Space / Enter confirm
    if (e.code === "ArrowUp") { e.preventDefault(); moveChoice(-1); return; }
    if (e.code === "ArrowDown") { e.preventDefault(); moveChoice(1); return; }
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (digit) { interact(Number(digit[1]) - 1); return; }
  }
  // E / Enter talk; Space only advances a conversation that is already open (in play it is the dodge, see keyboard.js)
  if (e.code === "Enter" || e.code === "KeyE" || (e.code === "Space" && dialogue.isOpen)) { e.preventDefault(); interact(undefined, e.code === "Space"); }
  if (e.code === "KeyT") checkTankard();
  if (midgame && !crossing && SKILL_KEYS[e.code]) { e.preventDefault(); castSkill(SKILL_KEYS[e.code]); }
  if (e.code === "Tab") { e.preventDefault(); if (!dialogue.isOpen && !company?.active && allowed("Journal")) journal.toggle(); }
  if (e.code === "KeyR" && !dialogue.isOpen && !state.player.defeated) brew();
  if (e.code === "KeyQ" && !dialogue.isOpen && !state.player.defeated) cycleDrink(1);
  const slot = /^Digit([1-4])$/.exec(e.code);
  if (slot && !dialogue.isOpen && !state.player.defeated) chooseDrink(Number(slot[1]));
  if (e.code === "KeyO") { music.toggleMute(); flash(music.muted ? "Sound off" : "Sound on"); }
});
// An outgoing frame becomes hidden on every doorway. Only the shell's
// visibility should pause a shared dungeon track.
const musicDoc = dungeonAudio?.music ? fsDoc : document;
function stopGameFx(){arcSfx?.stop();sfx.stop();combatSfx.stop();itemSfx.stop();wardenSfx?.stop();machinerySfx?.stop?.();innSfx?.stop?.();stage?.stopSounds?.();preview?.stopSounds?.();}
window.addEventListener("pagehide",()=>{stopGameFx();cultistScore?.stop();cultistBarks?.stop();});
const onVisibility = () => {
  if (musicDoc !== document && musicDoc.hidden) stopGameFx();
  music.setHidden(musicDoc.hidden);
  if(musicDoc.hidden)speech.stop();
};
musicDoc.addEventListener("visibilitychange", onVisibility);
window.addEventListener("pagehide", () => musicDoc.removeEventListener("visibilitychange", onVisibility));

// Which device the on-screen text talks about. Any key press switches to keys, any pad input to the pad.
function setInputMode(pad, mouse = false, touch = false) {
  device = touch ? "touch" : pad ? "pad" : mouse ? "mouse" : "keys";
  padMode = pad; setControlsMode(device);
}
window.addEventListener("keydown", () => setInputMode(false), true);
for(const type of ["pointerdown","pointermove"])window.addEventListener(type,e=>setInputMode(false,true,e.pointerType==="touch" && touchScreen.matches),true);
// ---- Gamepad: button presses become the same actions the keys trigger ---------------------------------
function cycleDrink(dir) {
  const ids = DRINKS.map((d) => d.id);
  let i = ids.indexOf(loadout.drink);
  for (let n = 0; n < ids.length; n++) {
    i = (i + dir + ids.length) % ids.length;
    if (drinkUnlocked(ids[i])) { chooseDrink(i + 1); return; }
  }
}
function checkTankard() {
  if (!company?.active && !dialogue.isOpen && !state.player.defeated && conversations["tankard-check"]) dialogue.open("tankard-check");
}
function padPress(b) {
  if(preview){preview.input(b);return;}
  if (leaving || townShot?.moving) return;
  if (company?.revealing) {
    if (b === "a" || b === "b") company.skipReveal();
    return;
  }
  const code = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", a: "Enter", b: "Escape", start: "KeyM", back:"Tab" }[b];
  if (market) { market.input(b === "pack" ? "Escape" : code); return; }
  if (journal.open) {
    if (journal.navigate && ["up","down","left","right","a"].includes(b)) return journal.navigate(b);
    const shortcut = notes && b === "y" ? "KeyQ" : fifth && b === "x" ? "KeyH" : null;
    journal.input(shortcut || (b === "lb" ? "PageUp" : b === "rb" ? "PageDown" : code));
    return;
  }
  if (!started && titleView.editName(b)) return;
  if (!started || pauseOpen) { if (code) menuInput(code); return; } // title / pause menus
  if (fifth && company.active && b==="b") {
    if(company.cancel()) dialogueInput.closed();
    return;
  }
  if (fifth && company.active && !dialogue.isOpen) return;
  if(firstFight.paused() && !invOpen && !dialogue.isOpen && b!=="start"){
    if(b==="a" || (b==="pack" && firstFight.supply==="heal"))resumeLesson();
    else if(b==="lt" && firstFight.supply==="refill"){ resumeLesson(); brew(); }
    return;
  }
  if (midgame && !crossing && SKILL_PAD[b]) { castSkill(SKILL_PAD[b]); return; }
  if (b === "pack") {
    if (invOpen) closeInventory();
    else if (!company?.active) openInventory();
    return;
  }
  if (practice && !invOpen && b === "a") return;
  if (!(invOpen && (invMenu.managing || invMenu.weaponsOpen || invMenu.keysOpen)) && lessons.visible && !lessons.field && !practice && b === "b") {
    skipLesson();
    closeInventory();
    return;
  }
  if (!invOpen && lessons.hasButtons) {
    if (b === "a") { lessons.confirmButton(); return; }
    if (["up", "down", "left", "right"].includes(b)) {
      lessons.navigate(b === "up" || b === "left" ? -1 : 1);
      return;
    }
  }
  if (invOpen) { // the backpack on a pad: D-pad moves, A picks / combines / uses, B backs out, Start / View close it
    if (invMenu.keysOpen && ["x","y","lt","rb"].includes(b)) return;
    if (invMenu.weaponsOpen && ["x","y","lt"].includes(b)) return;
    if (b === "lt") { invInput("KeyG"); return; }
    if (invMenu.warning && b === "y") { invInput("Delete"); return; }
    if (invMenu.managing && ["x","y","rb"].includes(b)) return;
    if (b === "rb") { changeVessel(); return; }
    if (b === "lb") { invMenu.cancel(); return; }
    if (b === "y" || b === "x") { packHelp(b === "y" ? "pack" : "craft"); return; }
    if (b === "start" || b === "back") closeInventory();
    else if (code) invInput(code);
    return;
  }
  if (b === "start") { openPause(); return; }
  if (b === "back") { if (!dialogue.isOpen && !company?.active && allowed("Journal")) journal.toggle(); return; }
  if (b === "check") { checkTankard(); return; }
  if (dialogue.choosing) {
    if (b === "b" && dialogue.isReturnToSenderSendChoice?.()) {
      dialogue.close(); dialogueInput.closed(); releaseNpcFacing();
      return;
    }
    if (b === "up") { moveChoice(-1); }
    else if (b === "down") { moveChoice(1); }
    else if (b === "a") interact();
    return; // a choice has to be made: B does not skip it
  }
  if (b === "a") interact();
  else if (b === "b") {
    if (company?.active) return;
    if (dialogue.isOpen) { dialogue.close(); dialogueInput.closed(); releaseNpcFacing(); } // leave the conversation (its effects only apply when heard to the end)
  } else if (b === "lt" && !dialogue.isOpen && !state.player.defeated) brew();
  else if (b === "y" && !dialogue.isOpen && !state.player.defeated) cycleDrink(1); // Y cycles the drinks (RB is the spill, RT the foam splash, LB the block)
}

// Autosave: right after the story changes (a conversation ended), and every few seconds for
// position and health. Only manualSave commits progress to the named slot.
let lastStoryVersion = story.version, sinceSave = 0;
const roundCheckpoint = devStory && saves ? round?.watchRoundCheckpoints(story) : null;
function saveNow() {
  if (!started || leaving || expanse || duelStory) return;
  const save=makeSave(state,story);
  session.write(save,music.introTime);
  if(keepsItself && save && !saves.write(save) && !saves.isCurrent(save)) hud.say("Save failed. Check browser storage.",3000);
}
if (started && !resume) {
  saveNow();
  if ((devStory || town) && saves && !loaded) manualSave();
}
function autosave(dt) {
  const completed = roundCheckpoint?.();
  if (completed) {
    const result = manualSave();
    hud.say(result === "Game saved" ? (completed.notice ?? completed + " complete") + " · Checkpoint saved" : result, 3800);
  }
  sinceSave += dt;
  if (story.version !== lastStoryVersion || sinceSave >= 5) { lastStoryVersion = story.version; sinceSave = 0; saveNow(); }
}
window.addEventListener("pagehide", saveNow);
document.addEventListener("visibilitychange", () => { if (document.hidden) saveNow(); });

// Room feedback: on-screen cues, the "cleared" banner, and the Retry / Return menu after a defeat (rooms with `retryOnDefeat`).
const cueDone = new Set(), cueInside = new Set();
let wasCleared = room.clearFlag ? !!story.get(room.clearFlag) : false, defeatSince = 0;
let autoDefeat = null;
function roomFeedback(dt) {
  const cleared = room.clearFlag ? !!story.get(room.clearFlag) : false;
  if (cleared && !wasCleared && room.clearMessage) {
    const searching = room.id === "dry_vault" && story.get("track_nell");
    hud.say(searching ? "Guardian down · Hoist north" : room.clearMessage, 3400);
  }
  else if (cleared && !wasCleared) { hud.say("DUNGEON CLEARED\nThe gate grinds open", 4500); flash("The clear gate is open"); }
  wasCleared = cleared;
  if (!cleared && !pauseOpen && !leaving) for (const c of room.cues || []) {
    if (!story.matches(c.when)) continue;
    const here = inZone(state.player, c);
    if (here && !cueInside.has(c.id) && !cueDone.has(c.id)) { cueDone.add(c.id); hud.say(padMode ? caption(c.pad) : c.keys, 5200); }
    if (here) cueInside.add(c.id); else cueInside.delete(c.id);
  }
  // Automatic respawns keep ticking. Only choice-based defeats pause play.
  if (updatedGameplay && !room.retryOnDefeat && state.player.defeated && !autoDefeat) {
    autoDefeat = { ...defeatPresentation(nextCampaignEpitaph()), items: [] };
  } else if (autoDefeat && !state.player.defeated) {
    autoDefeat = null;
    pauseView.hide();
  }
  if (room.retryOnDefeat && state.player.defeated && !pauseOpen && !leaving) {
    defeatSince += dt;
    if (defeatSince > 1.2) {
      if(smash){
        const to=retreat(state,registry,story);
        pauseMenu.openDefeat(deathLine(story,smashSeed),to.label);
        // Reloading the death screen must honour the same retreat as Retry.
        const next=createStory();
        next.load(story.toJSON());
        resumeTrail(next,to);
        const p=state.player;
        const revived={...state,player:{...p,x:to.x,y:to.y,hp:p.maxHp,defeated:false,
          loadout:{...p.loadout,fill:capacity(p.loadout)}}};
        if(to.room===room.id)session.write(makeSave(revived,next),music.introTime);
        else {
          const enemies=checkpointBattle(state,next,registry[to.room]);
          session.write({...makeTransitionSave(revived,next,to),enemies},null);
        }
      } else pauseMenu.openDefeat(updatedGameplay ? nextCampaignEpitaph() : undefined);
      pauseOpen=true;
    }
  } else if (!state.player.defeated) defeatSince = 0;
}

let last = performance.now();
let menuRedrawAt = 0;
const invalidateMenuFrame = () => { menuRedrawAt = 0; };
window.addEventListener("resize", invalidateMenuFrame);
canvas.addEventListener("webglcontextrestored", invalidateMenuFrame);
function setHidden(element, hidden) {
  if (element.hidden !== hidden) element.hidden = hidden;
}
document.addEventListener("visibilitychange", () => {
  if(document.hidden)stopGameFx();
  clearActions();
  last = performance.now(); // no catch-up attack when returning from a hidden tab
});
function frame(now) {
  const frameSeconds = Math.max(0, Math.min(0.25, (now - last) / 1000));
  last = now;

  if(daybreak) {
    if(!document.hidden && !leaving) daybreak.time+=frameSeconds;
    const t=daybreak.time;
    daylight.style.background=t<1.35?"#100d1a":"#fffae3";
    daylight.style.opacity=t<1.35?Math.min(.52,t,1.35-t):Math.min(1,(t-1.35)*.88);
    if(t>=2.9 && !leaving) {
      const {to}=daybreak;
      goToRoom(to);
      if(!leaving) {daylight.remove();daybreak=null;}
    }
  }
  if (townShot && !menuOpen() && !document.hidden && !leaving && (townShot.active || !dialogue.isOpen)) {
    const entering=!townShot.active;
    townShot.update(frameSeconds,state.player,dialogue,stillTown.matches);
    if (!entering && !townShot.active) townShot=null;
    else if (entering && townShot.active) {
      clearActions();
      // The network makes the split durable when the introductions finish.
      if (!network) {
        story.apply({[townArrived]:true});
        manualSave();
      }
    }
  }
  const pad = gamepad.poll(frameSeconds, !pausedForUI(), shoot.active, journal.open);
  if (pad.presses.length || Object.values(pad.intent).some(Boolean) || Math.abs(pad.scrollY)>.22) setInputMode(true);
  if (journal.open) journal.scrollStick(pad.scrollY,frameSeconds);
  if (pad.presses.length) {
    document.activeElement?.closest("#party button")?.blur();
    music.unlock();
    stage?.unlock();
  }
  returnGuard = suppressReturn(pad,returnGuard);
  travelInput = pad.intent;
  const wasPaused = pausedForUI();
  const closingOverlay = (journal.open || (lessons.visible && !lessons.field && !practice)) && pad.presses.includes("b");
  const selectingLesson = lessons.hasButtons;
  // Menu selection must not steer Jim. Keep the stick free for live combat drills.
  if (selectingLesson) {
    pad.intent.moveX = pad.intent.moveY = 0;
  }
  if(smashIntro?.open) smashIntro.input(padMode,pad.presses,device==="touch");
  else if (!daybreak) {
    // A name confirmation or cancellation must not move the returning slot list.
    if (!started && pad.presses.length && titleMenu.view().nameInput !== undefined)
      padPress(pad.presses.includes("b") ? "b" : pad.presses[0]);
    else for (const b of pad.presses) {
      padPress(b);
    }
  }
  const held = mergeIntent(mergeIntent(keyboard.getIntent(), pad.intent),touchMove);
  if (fifth && state.t5Release && !pausedForUI()) {
    if (!held.moveX && !held.moveY) state.t5Release=false;
    held.moveX = held.moveY = 0;
  }
  const paused = pausedForUI();
  if (paused || wasPaused || state.player.defeated || closingOverlay) clearActions();
  else if (!selectingLesson) {
    if (canShoot()) {
      if (!gamepad.connected) shoot.cancel("pad");
      else if (pad.presses.includes("rb")) shoot.begin("pad",now);
      const aiming = shoot.isAiming(now);
      if (aiming && pad.dpadStep) rotateAim(pad.dpadStep);
      else if (aiming && pad.dpadVerticalStep) rotateAim(pad.dpadVerticalStep,true);
      if (gamepad.connected && !pad.intent.ranged) releaseShot("pad",pad.intent);
      if (shoot.active && pad.presses.some(key => ["x","b","rt"].includes(key))) shoot.cancel();
      if (aiming) held.moveX = held.moveY = 0;
      actions.samplePad({...pad,presses:pad.presses.filter(key => key !== "rb" &&
        (!aiming || !["left","right","up","down"].includes(key)))});
    } else {
      shoot.cancel();
      actions.samplePad(pad);
    }
  }
  // Only a fresh hold in the drill can skip it. Ignore A carried over from dialogue.
  if ((!practice && !lessons.field) || paused || wasPaused || !gamepad.confirmHeld) skipHeld = null;
  else if (pad.presses.includes("a")) skipHeld = 0;
  else if (skipHeld !== null) {
    skipHeld += frameSeconds;
    if (skipHeld >= 1) skipLesson();
  }
  // Charge only the remaining hitstop, so a partial frame is never lost.
  const stopped = paused ? 0 : Math.min(freeze, frameSeconds);
  freeze -= stopped;
  const playSeconds = paused ? 0 : frameSeconds - stopped;
  const simStart = stress && performance.now();
  const alpha = clock.advance(playSeconds, (dt) => {
    if(duelStory && crossing.pendingPresentation(state))return;
    if (mechanisms && !state.player.defeated) tickMechanisms(state,story);
    if (roads && room.wayroad) roads.updateRoad(state,story);
    if (rivals && room.id === "uw_1") rivals.tendVault(state);
    if (smash) {
      state.player.speed=baseWalkSpeed*(story.get("smash_speed") ? 1.25 : 1);
      applySmashFittings();
    }
    if(smash && !story.get("smash_here"))trackChamber(state,story);
    step(state, firstFight.prepare(actions.consume(held)), dt);
    if(smash)trackChamber(state,story);
  });

  if(crossing && !expanse && !paused && state.midgame.reveal && !preview){
    clearActions();stopGameFx();
    const restart=()=>leave(campaignUrl("newgame=1"),true);
    const {scene,audio}=crossing.rescue(state,music,combatSfx.volume,restart);
    preview=openDrink(()=>{preview=null;exitToTitle();},scene,audio);
  }
  const simTime = stress && performance.now()-simStart;
  if (started && musicOn && !playlistMode) { const track = zones.update(state.player.x, state.player.y); if (track) music.play(track); }
  if (!menuOpen()) dialogue.update(frameSeconds);
  if (fifth && isAwakening(room.id)) stageEl.classList.toggle("blockhead",company?.scene==="wild_wake" && story.get("t5_beat")===2);
  // Story effects drive the world: gates open when their flag is set; defeating a patrol sets flags.
  if (!paused && evaluateTriggers(room.triggers, state.enemies, story, wavesCleared(state)) && (storyRun || room.dungeon)) {
    restoreVictories(state, story);
  }
  if (started && company && !daybreak) company.update(frameSeconds, firstFight.paused() || menuOpen() || document.hidden || leaving, lessons.visible);
  if (started && !paused) roomFeedback(frameSeconds);
  if (!menuOpen()) syncMug();
  if(duelStory && started && !menuOpen() && !leaving && !state.player.defeated){
    const pending=crossing.pendingPresentation(state);
    if(pending==="last_stand" && !preview && !dialogue.isOpen){
      clearActions();stopGameFx();preview=openLastStand(()=>{preview=null;exitToTitle();},music);
    }else if(pending && pending!=="last_stand" && !dialogue.isOpen && !preview){
      clearActions();dialogue.open(pending);
    }
  }
  trialHud?.update(!started || menuOpen() || state.player.defeated);
  if (midgameHud) midgameHud.update(snapshot(state), !started || menuOpen() || state.player.defeated, device);
  if (!menuOpen() && hasEconomy && (!room.plan || room.plan.rootV2) && story.version !== paidVersion) {
    const earned = settlePayments(story);
    paidVersion = story.version;
    if (earned) flash("+" + earned + " " + currencyName(earned));
  }
  if (!menuOpen()) for (const g of room.gates || []) if (g.openWhen) setGateOpen(state, g.id, !!story.get(g.openWhen));
  if (!pausedForUI() && !practice && !company?.active) checkZones();
  if (storyRun) updateAdventure(frameSeconds);
  updatePassageLine();
  {
    const aiming = !paused && canShoot() && shoot.isAiming(now);
    touchControls.update(paused || state.player.defeated,device!=="touch",aiming);

    setHidden(chapter, !aiming);
    if (aiming) {
      const touch = device === "touch";
      const key = padMode ? caption("RB") : touch ? "Blast" : "X";
      const select = padMode ? caption("D-pad") : touch ? "Target buttons" : "Arrows";
      chapter.textContent = select + " to aim · Release " + key + " to fire";
    }
    setHidden(aimMark, !aiming);
  }
  updateJournalProgress();
  if(smash)checkSmashTips();
  journal.update();
  if (started) {
    const blocked = smashIntro?.open || !!daybreak || !!market || pauseOpen || journal.open || dialogue.isOpen || company?.active || leaving || document.hidden;
    const bag = state.player.inventory.backpack;
    const picked = invOpen && !market ? bag[invMenu.picked]?.itemId : null;
    const canSwitch = DRINKS.some(d => d.id !== "lager" && drinkUnlocked(d.id));
    const lesson = midgame ? null : (!blocked && !invOpen && !state.player.defeated && firstFight.hint(padMode,device === "touch")) || fieldGuide.tick({ blocked, elapsed:frameSeconds,
      deferThreat:fifth && story.get("t5_c01_first_pending"),
      afterTankard:fifth && story.get("t5_c01_first_spoken"), hasAimTarget, pack: invOpen && !market, picked, device,
      modes: loadout.drink !== "lager", canSwitch, aiming: shoot.active, busy: hud.speaking || hud.showingNotice });
    requiredLesson = !!lesson?.required;
    practice = lesson?.move || null;
    const slot = picked && picked === lesson?.item ? invMenu.picked : bag.findIndex(s => s?.itemId === lesson?.item);
    const step = invOpen && padMode && lesson?.target === "item" ? lesson.id + ":" + lesson.position : "";
    if (step && step !== guidedStep && slot >= 0) invMenu.setCursor(slot);
    guidedStep = step;
    if (invOpen) drawInventory();
    const showShortcuts = !blocked && !invOpen && !state.player.defeated && (!lesson || (quietAdventure && lesson.brief && !lesson.paused));
    lessons.draw(lesson, device, invOpen, showShortcuts,
      slot, picked && picked !== lesson?.item && !lesson?.combining, canSwitch);
  }
  if (started && !pauseOpen && !journal.open) autosave(frameSeconds);
  if (!started) {
    const v = titleMenu.view();
    if (padMode && v.nameInput !== undefined) v.padName = true;
    titleView.show(device==="touch" && v.footer ? {...v,footer:"Tap to select"} : padMode && v.footer ? { ...v, footer: caption("D-pad  Navigate   \u2022   A  Select   \u2022   B  Back") } : v); }
  if (pauseOpen) {
    const menu = pauseMenu.view();
    if (adventure && menu.screen === "main") menu.small = `Slot ${saves.id} · ${saves.name}`;
    if (["main", "settings", "confirm-exit", "summary", "defeat"].includes(menu.screen)) menu.footer = device==="touch"?"Tap to select · Swipe to scroll":padMode ? caption("D-pad   Navigate\nA   Select\nB   Back") : "Up / Down   Navigate\nEnter   Select\nEsc   Back";
    pauseView.show(menu);
  } else if (autoDefeat) pauseView.show(autoDefeat);
  refreshStations();
  if(started && folklore.length && !pausedForUI() && !invOpen && !journal.open && !state.player.defeated){
    folkloreTime+=playSeconds;stepFolklore(state,folklore,folkloreTime,playSeconds);
  }
  const near = townShot?.active || daybreak || journal.open || invOpen || company?.active || dialogue.isOpen || pauseOpen ? null : (findInteractable(state) ?? nearFolklore(state,folklore));
  // In the isolated preview, follow the ledger choice with the actual bar follow-up.
  if (chapterRun?.id==="intro_tap" && !company.active && !pausedForUI() &&
      story.get("gi_tap") && !story.get("gi_brief")) company.begin("gi_handwriting");
  const page = stage?.visual.memory?.page ?? dialogue.view();
  dialogueView.render(page, promptFor(near));
  if (introMode==="preview" && !leaving && story.get(introEnds[chapterRun.id])) exitToTitle();
  introView?.(dialogue.narrative??company,page,!started||pauseOpen||leaving);
  cultistView?.(state.midgame.phase,page,!started||pauseOpen||leaving);
  dialogueInput.rendered(page.choices);
  if (writingCue(page, now) && !pauseOpen && !speech.active) sfx.play("write");
  { const s = dialogueSound(dialogueWasOpen, dialogue.isOpen); dialogueWasOpen = dialogue.isOpen; if (s) sfx.play(s); }
  if (music.muted && !fxWasMuted) { speech.stop(); stopGameFx(); }
  fxWasMuted=music.muted;
  const inPub = started && c01Pending && company.scene === "wild_pint";
  if(cultistBarks){
    const m=state.midgame,p=state.player;
    const safe=p.hp>1 && m.ticks-m.arrival<795 && (p.hp>2 || (m.route?.fire??m.nextCast+54)-m.ticks>=165);
    const bark=cultistBarks.update(m.phase,playSeconds,!pausedForUI()&&!speech.active&&!music.muted&&!document.hidden&&!p.defeated&&!leaving,{reinforced:!!m.waveIndex,safe});
    if(bark)hud.say(bark.speaker+": "+bark.text,bark.scene==="cultist_react"?3400:bark.scene==="cultist_reinforce"?2750:2100);
  }
  const scoreMix=cultistScore&&started&&!leaving?cultistScore.update(state.midgame.phase,frameSeconds):1;
  music.update(frameSeconds, cultistScore && state.midgame.phase==="handoff" ? (preview?.narrating ? .4 : scoreMix) : (preview?.mix ?? (pauseOpen ? 0.5 : inPub ? 0.75 : 1))*scoreMix);
  // The pub owns the full frame. Keep input, dialogue and music above
  // running, but don't render a hidden dungeon or repaint its HUD.
  if (inPub || (crossing && preview)) {
    requestAnimationFrame(frame);
    return;
  }
  // Only the world behind these menus is frozen. Keep input, menu labels
  // and audio at full speed. Refresh occasionally for late-loading art.
  if (!started || pauseOpen) {
    if (now < menuRedrawAt) {
      requestAnimationFrame(frame);
      return;
    }
    menuRedrawAt = now + 500;
  } else menuRedrawAt = 0;
  const snap = snapshot(state);
  if (room.returnToSender) {
    snap.letterStations = state.interactables;
    snap.returnToSenderLetterVisible = rivals.returnToSenderLetterVisible(story);
  }
  if(daybreak) snap.daylight=Math.min(1,Math.max(0,(daybreak.time-.45)/1.55));
  snap.showCombatOutlines = canShowCombatOutlines && showCombatOutlines && !paused;
  setHidden(collisionLegend, !snap.showCombatOutlines);
  if (room.plan || fifth || room.house) { snap.mechanisms = story.snapshot(); snap.mechanismVersion = story.version; }
  else if (mechanismFlags.length) snap.mechanisms = Object.fromEntries(mechanismFlags.map(flag => [flag, story.get(flag)]));
  if (sandbox) snap.showBounds = !!story.get("lab_bounds");
  if (stage) snap.company = stage.visual;
  if (roads) {
    snap.company = {actors:partyCast.map(n=>state.party.find(c=>c.id===n.id) ?? {id:n.id,hidden:true})};
    for(const n of room.npcs) if(n.leaveWhen && story.get(n.leaveWhen)) snap.company.actors.push({id:n.id,hidden:true});
  }
  if (room.ireland && story.get("ie_bus")) snap.company = {...snap.company,actors:[...(snap.company?.actors??[]),{id:"ie_stranger",hidden:true}]};
  if (townShot?.active) snap.company = {...snap.company,focus:townShot.focus};
  if (roaming) roaming(snap,playSeconds,pausedForUI() || wasPaused || company.active ||
    lessons.visible || !!near || !!freeze || !!rumbleTime);
  if (midgame) snap.company = { actors: state.party };
  // Keep the major gate and the opponents jointly in frame on the native
  // approach. Follow the player again if they retreat toward the road.
  if(duelStory&&state.midgame.phase!=="road"&&state.midgame.phase!=="handoff"&&!state.rescue&&state.player.y<24){
    snap.company.focus={x:16,y:Math.max(10.8,state.player.y-7),amount:.90,zoom:.84};
  }
  if(claudeReveal)crossing.pose(snap,state);
  rescueUI?.(snap.rescue,device,pauseOpen||leaving);
  if(folklore.length)snap.company={...snap.company,actors:[...(snap.company?.actors||[]),...folklorePoses(folklore,folkloreTime)]};
  if (snap.inn?.leave && !leaving) goToRoom(snap.inn.leave);
  if (snap.nightCart?.leave && !leaving) goToRoom(snap.nightCart.leave);
  const ma = room.guild && snap.enemies.find(e=>e.guildRole==="ma");
  const courier=duelStory && state.enemies[0];
  bossBar?.(duelStory ? courier&&{hp:courier.hp,maxHp:courier.maxHp,awake:state.midgame.phase==="fight",phase:courier.duelPhase,open:state.midgame.until>state.midgame.ticks,call:crossing.strangerCall(state.midgame)} : ma ? {...ma, awake:ma.awake && ma.hp>0, phase:ma.verse, open:ma.exposed,
    call:ma.exposed ? "Winded! Strike!" : ["","West bell","East bell","Both bells"][ma.verse]} : room.blackthorn ? snap.enemies.find(e=>e.blackthorn) : snap.porter ?? snap.brawl, started && !pauseOpen && !journal.open && !invOpen);
  cultistBars?.(state,started&&!pauseOpen&&!journal.open&&!invOpen);
  hud.render(snap.player, !updatedGameplay && !(room.retryOnDefeat && pauseOpen));
  const partyVisible = !(fifth && company.scene==="register") && started && !pauseOpen && !invOpen && !journal.open && !leaving;
  renderParty(state.party, partyVisible, state.player);
  if (wallet) {
    setHidden(wallet, !partyVisible);
    const amount = balance(story);
    if (wallet.textContent !== String(amount)) {
      wallet.textContent = String(amount);
      wallet.setAttribute("aria-label", amount + " " + currencyName(amount));
    }
  }
  // Measure the slide only after the wallet and party have returned from the journal.
  if (started && compass) {
    const covered = routed || pilot
      ? !partyVisible || document.hidden || daybreak || company?.active || company?.revealing
      : pausedForUI() || practice || company?.active || market;
    const updating = updates && drawUpdate(covered || pausedForUI() || lessons.visible ||
      state.player.defeated || hud.showingNotice || !allowed("Journal"),now);
    compass.draw(state.player, covered, now, journal.open, updating);
  }
  tradePrompt.classList.toggle("trade", !!near?.target.device?.market);
  hud.renderAbilities([ // every combat button, in the same order as the controller's face / shoulder layout; keys follow the last device used
    { key: padMode ? caption("X") : "Z", name: "Smack", frac: fighter?.swingCooldown ? (state.player.cooldowns.tankard || 0)/fighter.swingCooldown : 0 },
    { key: padMode ? caption("RB") : "X", name: "Blast", frac: snap.player.cooldowns.spill },
    { key: padMode ? caption("RT") : "C", name: fighter?.skill || "Foam", frac: snap.player.cooldowns.splash, note: loadout.fill < ATTACKS.splash.cost ? "refill" : "" },
    { key: padMode ? (lessons.visible && !lessons.field && !practice ? "–" : caption("B")) : "Space", name: "Dodge", frac: snap.player.cooldowns.dodge },
    { key: padMode ? caption("LB") : "Shift", name: "Block", frac: 1 - snap.player.guard.value / snap.player.guard.max, note: snap.player.guard.broken > 0 ? "BROKEN" : "" }
  ].filter((_,i)=>firstFight.visible(i)).concat(midgame ? SKILLS.filter(id=>unlocked(state,id)).map(id=>({
      key: skillLabel(room.midgame.abilities[id], device), name: room.midgame.abilities[id].name,
      frac: snap.midgame.cooldowns[id], note: id==="slam" && loadout.fill < room.midgame.abilities.slam.cost ? "refill" : "" })) : []).map(a=>device==="touch"?{...a,key:""}:a));
  hud.renderLoadout({ showBlast:allowed("ranged"),showPack:allowed("Backpack"),name: fighter?.id === "farty" ? "Wind Staff" : mugDef(loadout.mug).name, fill: loadout.fill, capacity: capacity(loadout) }, resources(),
    DRINKS.map((d, i) => ({ key: device==="touch"||padMode ? "" : i + 1, name: d.name, unlocked: drinkUnlocked(d.id), selected: loadout.drink === d.id })));
  const drawStart = stress && performance.now();
  renderer.draw(snap, alpha, menuOpen() || (paused && !company?.active) ? 0 : frameSeconds);
  thought.follow(snap.player, renderer.npcLabelPosition, dialogue.isOpen || !!company?.active || pausedForUI() || state.player.defeated);
  stressMeter?.(now, paused || !started, simTime, performance.now()-drawStart);
  if (!aimMark.hidden) {
    const picked = chooseAim(aimList(),shoot.selected);
    const p = state.player, f = shootFacing();
    const at = picked?.target || { x:p.x+f.x*2.2,y:p.y+f.y*2.2 };
    const {left,top} = renderer.npcLabelPosition(at);
    aimMark.style.left = left+"%";
    aimMark.style.top = top+"%";
    aimMark.classList.toggle("locked",!!picked);
  }
  drawQuestMarkers();
  drawSigns?.();
  if (guide) {
    guideLabel.hidden = pausedForUI() || !!practice || !!company?.active || story.get("dry_guide");
    if (!guideLabel.hidden) {
      const { left, top } = renderer.npcLabelPosition(guide);
      guideLabel.style.left = left + "%";
      guideLabel.style.top = top + "%";
    }
  }
  requestAnimationFrame(frame);
}
const drawSigns = room.signs && createSigns(room.signs);
function createSigns(signs) {
  const labels = signs.map(sign => {
    const label = document.createElement("span");
    label.textContent = sign.name;
    label.style.cssText = "position:absolute;transform:translate(-50%,-50%);background:#322018ed;color:#ffe7a7;border:1px solid #bf9554;border-radius:3px;padding:1px 5px;white-space:nowrap;font:bold clamp(11px,1.35vw,24px) Georgia;pointer-events:none";
    stageEl.append(label);
    return {label,sign};
  });
  return () => {
    for (const {label,sign} of labels) {
      const {left,top} = renderer.npcLabelPosition(sign);
      label.hidden = !started || pausedForUI() || left<7 || left>93 || top<12 || top>87;
      if (!label.hidden) {
        label.style.left = left+"%";
        label.style.top = top+"%";
      }
    }
  };
}
// In Six the laundry and the supper table start conversations with Melvin.
const sideStations = sixth ? state.interactables.filter(t=>["laundry","tc4_rts_hare_mark"].includes(t.id)) : [];
const questMarkers = roads || network || fifth ? [...state.npcs, ...sideStations, ...(room.cast || []).filter(npc => npc.homeRoom === room.id)]
  .filter(npc => npc.dialogue)
  .map(npc => {
    const icon = document.createElement("span");
    icon.className = "quest-marker";
    icon.hidden = true;
    stageEl.append(icon);
    return { npc, icon, kind: null };
  }) : [];
let questMarkerVersion = -1;
function drawQuestMarkers() {
  if (!questMarkers.length) return;
  if (story.version !== questMarkerVersion) {
    questMarkerVersion = story.version;
    for (const marker of questMarkers) {
      const kind = network ? network.marker(marker.npc,story,sixth) :
        roads ? roads.marker(marker.npc,story) : rivals.questMarker(marker.npc,story,state);
      marker.kind = kind==="offer" ? "side" : kind;
      if (marker.kind) {
        marker.icon.dataset.kind = marker.kind;
        const offer = kind==="offer" || (kind==="side" && !network && rivals?.sideOffer?.(marker.npc,story));
        marker.icon.textContent = marker.kind === "main" || offer ? "!" : "+";
        marker.icon.setAttribute("role", "img");
        marker.icon.setAttribute("aria-label", marker.kind === "main" ? "Main quest available" : "Side quest available");
      }
    }
  }
  const covered = !started || pausedForUI() || state.player.defeated;
  for (const { npc, icon, kind } of questMarkers) {
    if (covered || !kind) {
      icon.hidden = true;
      continue;
    }
    const { left, top } = renderer.npcLabelPosition(npc);
    icon.hidden = left < 3 || left > 97 || top < 9 || top > 95;
    if (icon.hidden) continue;
    icon.style.left = left + "%";
    icon.style.top = top + "%";
  }
}
await new Promise((resolve, reject) => requestAnimationFrame(now => {
  try { last = now; frame(now); resolve(); }
  catch (error) { reject(error); }
}));

// Handy for debugging in the console; not used by the game itself.
window.__jack = { state, story };
