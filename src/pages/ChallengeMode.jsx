import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Check, Lock, Play, Shield, Sparkles, ChevronRight, AlertTriangle } from "lucide-react";
import { PixelBackdrop } from "@/components/game/GameUI";
import PixelFontText from "@/components/game/PixelFontText";
import { CHALLENGES } from "@/game/challenges";
import { WEAPON_ORDER, WEAPONS, ABILITIES, isLevelSelectUnlocked, isWeaponOwned, loadSave, sfx, getAllowedWeapons, isChallengeUnlocked, getChallengeBatchSRankCount, getChallengeBatch, isChallengeBatchUnlocked } from "@/game/core";
import { getLevel } from "@/game/world";

export default function ChallengeMode() {
  const navigate = useNavigate();
  const save = useMemo(() => loadSave(), []);
  const [character, setCharacter] = useState(0);
  const [weaponA, setWeaponA] = useState("buster");
  const [weaponB, setWeaponB] = useState("blade");
  const [selected, setSelected] = useState(1);
  const [showDetail, setShowDetail] = useState(false);

  const mainCampaignUnlocked = isLevelSelectUnlocked(save);
  const emblems = save?.challengeEmblems || [];
  const challenge = CHALLENGES.find(c => c.id === selected) || CHALLENGES[0];
  const ownedWeapons = WEAPON_ORDER.filter((id) => isWeaponOwned(save, id));
  const level = getLevel(challenge.id);
  const challengeBatch = getChallengeBatch(challenge.id);
  const batchUnlocked = isChallengeBatchUnlocked(save, challengeBatch);
  const challengeUnlocked = isChallengeUnlocked(save, challenge.id);
  const sRanksInBatch = getChallengeBatchSRankCount(save, challengeBatch);
  
  // Calculate available abilities and weapons for selected challenge
  const availableAbilities = useMemo(() => {
    if (!challenge || challenge.noAbilities || challenge.restrictedAbilities?.includes("*")) return [];
    const restricted = new Set(challenge.restrictedAbilities || []);
    return Object.values(ABILITIES).filter(a => !restricted.has(a.id));
  }, [challenge]);
  
  // Get weapon rules for the challenge
  const weaponRules = level?.weaponRules || level?.challengeModifiers?.weaponRules;
  
  const availableWeapons = useMemo(() => {
    if (!challenge) return ownedWeapons;
    const restricted = new Set(challenge.restrictedWeapons || []);
    return ownedWeapons.filter(id => !restricted.has(id));
  }, [challenge, ownedWeapons]);
  
  // Get allowed weapons with rules applied
  const allowedWeaponsData = useMemo(() => getAllowedWeapons(save, level), [save, level]);
  const allowedWeaponIds = new Set(allowedWeaponsData.filter(w => w.allowed).map(w => w.id));

  if (!save) return null;

  const isAvailable = challengeUnlocked;
  const done = emblems.includes(challenge.id);
  const isFirstInBatch = challenge.id === (challengeBatch - 1) * 8 + 1;

  const goToLoadout = () => {
    sfx("select");
    navigate(`/stage/${challenge.id}/loadout?mode=challenge&challenge=${challenge.id}&char=${character}&w1=${weaponA}&w2=${weaponB}&from=challenge`);
  };

  const launch = () => {
    if (!mainCampaignUnlocked || !batchUnlocked || !isAvailable) return;
    sfx("select");
    // Navigate directly to stage with challenge params
    navigate(`/stage/${challenge.id}?challenge=${challenge.id}&char=${character}&w1=${weaponA}&w2=${weaponB}`);
  };

  return <div className="pa-root relative min-h-screen overflow-hidden bg-[#05060d] text-white">
    <PixelBackdrop variant="purple" />
    <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-8">
      <header className="flex items-center justify-between border-b border-white/10 pb-4">
        <button onClick={() => navigate("/")} className="pa-pixel flex items-center gap-2 text-[8px] text-[#c6d2f2]/60"><ArrowLeft size={14}/> MAIN MENU</button>
        <div className="text-right">
          <PixelFontText text="CHALLENGE MODE" className="text-[13px] sm:text-[17px] text-white"/>
          <p className="pa-pixel mt-2 text-[7px] text-[#c6d2f2]/45">
            {mainCampaignUnlocked 
              ? `BATCH ${challengeBatch} OF 3 · ${sRanksInBatch}/6 S-RANKS FOR NEXT BATCH`
              : "CLEAR ALL 10 MAIN STAGES TO UNLOCK CHALLENGE MODE"
            }
          </p>
        </div>
      </header>
      
      {!mainCampaignUnlocked ? (
        <div className="pa-panel mt-10 p-8 text-center">
          <Lock className="mx-auto text-[#ffd166]"/>
          <p className="pa-pixel mt-4 text-[9px]">CHALLENGE MODE LOCKED</p>
          <p className="mt-2 text-sm text-[#c6d2f2]/60">Beat every main stage to open the challenge ladder.</p>
          <button onClick={() => navigate("/world")} className="pa-pixel mt-5 border border-[#4be3ff]/50 px-5 py-3 text-[8px] text-[#4be3ff]">RETURN TO WORLD MAP</button>
        </div>
      ) : !batchUnlocked ? (
        <div className="pa-panel mt-10 p-8 text-center">
          <AlertTriangle className="mx-auto text-[#ffd166]"/>
          <p className="pa-pixel mt-4 text-[9px]">BATCH {challengeBatch} LOCKED</p>
          <p className="mt-2 text-sm text-[#c6d2f2]/60">
            Earn <span className="text-[#ff3d8b] font-bold">{6 - sRanksInBatch}</span> more S-RANKS in Batch {challengeBatch - 1} to unlock Challenges {challengeBatch * 8 - 7}-{Math.min(challengeBatch * 8, 24)}.
          </p>
          <p className="pa-pixel mt-4 text-[7px] text-[#c6d2f2]/55">CURRENT: {sRanksInBatch}/6 S-RANKS</p>
          <button onClick={() => setSelected((challengeBatch - 1) * 8 + 1)} className="pa-pixel mt-5 border border-[#4be3ff]/50 px-5 py-3 text-[8px] text-[#4be3ff]">GO TO BATCH {challengeBatch - 1}</button>
        </div>
      ) : showDetail ? (
        // Challenge Detail View - Shows debuffs, banned weapons and abilities
        <div className="mt-5 flex flex-col gap-4">
          {/* Challenge Header */}
          <div className="pa-panel border border-[#2a2f52] bg-[#070a18]/80 p-4" style={{ borderColor: `${challenge.accent}66` }}>
            <div className="flex items-center justify-between">
              <span className="pa-pixel text-[7px] tracking-widest" style={{color: challenge.accent}}>TRIAL {String(challenge.id).padStart(2,"0")}</span>
              {done ? <Check size={16} className="text-[#7af6c8]"/> : isAvailable ? <Play size={14} style={{color: challenge.accent}}/> : <Lock size={14} className="text-white/30"/>}
            </div>
            <p className="pa-pixel mt-4 text-[10px]">{challenge.title}</p>
            <p className="mt-2 text-xs leading-relaxed text-[#c6d2f2]/55">{challenge.subtitle}</p>
            
            {/* Debuffs / Modifiers */}
            <div className="mt-3 pa-pixel flex flex-wrap gap-x-3 gap-y-1 text-[6px] text-[#c6d2f2]/45">
              <span className="px-2 py-1 bg-[#ff3d8b]/20 border border-[#ff3d8b]/30">HP {Math.round(challenge.health * 100)}%</span>
              <span className="px-2 py-1 bg-[#ff8a3d]/20 border border-[#ff8a3d]/30">DAMAGE {Math.round(challenge.damage * 100)}%</span>
              <span className="px-2 py-1 bg-[#4be3ff]/20 border border-[#4be3ff]/30">SPEED {Math.round(challenge.speed * 100)}%</span>
              <span className="px-2 py-1 bg-[#ffd166]/20 border border-[#ffd166]/30">INCOMING ×{challenge.incoming}</span>
              <span className="px-2 py-1 bg-[#a78bfa]/20 border border-[#a78bfa]/30">ENEMIES ×{challenge.enemy}</span>
              <span className="px-2 py-1 bg-[#7af6c8]/20 border border-[#7af6c8]/30">{challenge.lives} LIVES</span>
              {challenge.ammo ? <span className="px-2 py-1 bg-[#ff5a6e]/20 border border-[#ff5a6e]/30">AMMO {Math.round(challenge.ammo * 100)}%</span> : null}
              {challenge.disableDash ? <span className="px-2 py-1 bg-[#ff3d8b]/30 border border-[#ff3d8b]/50">NO DASH</span> : null}
              {challenge.disableReload ? <span className="px-2 py-1 bg-[#ff3d8b]/30 border border-[#ff3d8b]/50">NO RELOAD</span> : null}
              {challenge.disableSwap ? <span className="px-2 py-1 bg-[#ff3d8b]/30 border border-[#ff3d8b]/50">NO SWAP</span> : null}
              {challenge.noAbilities ? <span className="px-2 py-1 bg-[#ff3d8b]/30 border border-[#ff3d8b]/50">NO ABILITIES</span> : null}
              {challenge.forcedAffix ? <span className="px-2 py-1 bg-[#a78bfa]/30 border border-[#a78bfa]/50">FORCED AFFIX</span> : null}
              {challenge.boss ? <span className="px-2 py-1 bg-[#ffd166]/30 border border-[#ffd166]/50">BOSS RUSH</span> : null}
              {challenge.ultimate ? <span className="px-2 py-1 bg-[#0ea5e9]/30 border border-[#0ea5e9]/50">ULTIMATE</span> : null}
            </div>
          </div>

          {/* Restricted Abilities */}
          {(challenge.restrictedAbilities && challenge.restrictedAbilities.length > 0) || challenge.noAbilities ? (
            <div className="pa-panel border border-[#2a2f52] bg-[#070a18]/80 p-4">
              <PixelFontText text="RESTRICTED ABILITIES" className="text-[8px] text-[#ff3d8b]"/>
              {challenge.noAbilities ? (
                <p className="mt-2 text-xs text-[#c6d2f2]/50 text-center py-4">All abilities disabled for this trial.</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1 text-[6px] text-[#c6d2f2]/45">
                  {challenge.restrictedAbilities.map((id) => (
                    <span key={id} className="px-1.5 py-0.5 bg-[#ff3d8b]/15 border border-[#ff3d8b]/20">{ABILITIES[id]?.name || id}</span>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {/* Restricted Weapons */}
          {(challenge.restrictedWeapons && challenge.restrictedWeapons.length > 0) || (weaponRules && weaponRules.bannedWeapons && weaponRules.bannedWeapons.length > 0) ? (
            <div className="pa-panel border border-[#2a2f52] bg-[#070a18]/80 p-4">
              <PixelFontText text="RESTRICTED WEAPONS" className="text-[8px] text-[#ff3d8b]"/>
              <div className="mt-2 flex flex-wrap gap-1 text-[6px] text-[#c6d2f2]/45">
                {(challenge.restrictedWeapons || []).map((id) => (
                  <span key={id} className="px-1.5 py-0.5 bg-[#ff3d8b]/15 border border-[#ff3d8b]/20">{WEAPONS[id]?.name || id}</span>
                ))}
                {(weaponRules?.bannedWeapons || []).map((id) => (
                  <span key={id} className="px-1.5 py-0.5 bg-[#ff3d8b]/15 border border-[#ff3d8b]/20">{WEAPONS[id]?.name || id}</span>
                ))}
              </div>
            </div>
          ) : null}

          {/* Reward */}
          <div className="pa-panel border border-[#2a2f52] bg-[#070a18]/80 p-4 flex items-center justify-between">
            <div className="pa-pixel flex items-center gap-2 text-[7px] text-[#ffd166]/75">
              <Sparkles size={12}/> 
              {done ? `EMBLEM · CODE ${challenge.code}` : `REWARD · EMBLEM + ${challenge.code}`}
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => { setShowDetail(false); }}
                className="pa-pixel border border-[#4be3ff]/40 px-4 py-2 text-[8px] text-[#4be3ff]"
              >
                <ChevronRight size={12} className="mr-1" /> BACK
              </button>
              {isAvailable && (
                <button 
                  onClick={goToLoadout}
                  className="pa-pixel bg-[#4be3ff] px-4 py-2 text-[8px] text-[#05060d]"
                >
                  LOADOUT <ChevronRight size={12} className="ml-1" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        // Challenge List View
        <>
          <div className="mt-5 border border-[#2a2f52] bg-[#070a18]/80 p-4">
            <span className="pa-pixel text-[7px] text-[#c6d2f2]/45">TRIALS APPLY UNIQUE DEBUFFS · SELECT A TRIAL TO VIEW DETAILS</span>
          </div>
          <section className="mt-6 grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CHALLENGES.map((item) => {
              const itemBatch = getChallengeBatch(item.id);
              const itemBatchUnlocked = isChallengeBatchUnlocked(save, itemBatch);
              const itemUnlocked = isChallengeUnlocked(save, item.id);
              const itemDone = emblems.includes(item.id);
              const itemAvailable = itemBatchUnlocked && itemUnlocked;
              const restrictedAbilityCount = (item.restrictedAbilities || []).length;
              const restrictedWeaponCount = (item.restrictedWeapons || []).length;
              const isFirstInBatch = item.id === (itemBatch - 1) * 8 + 1;
              return (
                <button 
                  key={item.id} 
                  onClick={() => { setSelected(item.id); setShowDetail(true); }}
                  disabled={!itemAvailable}
                  className={`pa-panel group relative min-h-36 p-4 text-left transition duration-200 hover:-translate-y-1 ${selected === item.id ? "ring-1" : ""}`}
                  style={{ borderColor: `${item.accent}66`, boxShadow: selected === item.id ? `0 0 28px ${item.accent}22` : undefined, opacity: itemAvailable ? 1 : 0.5 }}
                >
                  <div className="flex items-center justify-between">
                    <span className="pa-pixel text-[7px] tracking-widest" style={{color: item.accent}}>TRIAL {String(item.id).padStart(2,"0")}</span>
                    {itemDone ? <Check size={16} className="text-[#7af6c8]"/> : itemAvailable ? <Play size={14} style={{color: item.accent}}/> : <Lock size={14} className="text-white/30"/>}
                  </div>
                  {isFirstInBatch && itemBatch > 1 && itemBatchUnlocked && (
                    <span className="pa-pixel text-[6px] text-[#ffd166] mt-1 block">BATCH {itemBatch} STARTER</span>
                  )}
                  <p className="pa-pixel mt-4 text-[10px]">{item.title}</p>
                  <p className="mt-2 text-xs leading-relaxed text-[#c6d2f2]/55">{item.subtitle}</p>
                  <div className="pa-pixel mt-3 flex flex-wrap gap-x-2 gap-y-1 text-[6px] text-[#c6d2f2]/45">
                    <span className="px-1.5 py-0.5 bg-[#ff3d8b]/15 border border-[#ff3d8b]/20">HP {Math.round(item.health * 100)}%</span>
                    <span className="px-1.5 py-0.5 bg-[#ff8a3d]/15 border border-[#ff8a3d]/20">DMG {Math.round(item.damage * 100)}%</span>
                    <span className="px-1.5 py-0.5 bg-[#4be3ff]/15 border border-[#4be3ff]/20">SPD {Math.round(item.speed * 100)}%</span>
                    <span className="px-1.5 py-0.5 bg-[#ffd166]/15 border border-[#ffd166]/20">IN ×{item.incoming}</span>
                    <span className="px-1.5 py-0.5 bg-[#a78bfa]/15 border border-[#a78bfa]/20">EN ×{item.enemy}</span>
                    <span className="px-1.5 py-0.5 bg-[#7af6c8]/15 border border-[#7af6c8]/20">{item.lives}L</span>
                    {item.ammo ? <span className="px-1.5 py-0.5 bg-[#ff5a6e]/15 border border-[#ff5a6e]/20">AMMO {Math.round(item.ammo * 100)}%</span> : null}
                    {item.disableDash ? <span className="px-1.5 py-0.5 bg-[#ff3d8b]/25 border border-[#ff3d8b]/40">NO DASH</span> : null}
                    {item.disableReload ? <span className="px-1.5 py-0.5 bg-[#ff3d8b]/25 border border-[#ff3d8b]/40">NO RELOAD</span> : null}
                    {item.disableSwap ? <span className="px-1.5 py-0.5 bg-[#ff3d8b]/25 border border-[#ff3d8b]/40">NO SWAP</span> : null}
                    {item.noAbilities ? <span className="px-1.5 py-0.5 bg-[#ff3d8b]/25 border border-[#ff3d8b]/40">NO ABILITIES</span> : null}
                    {item.forcedAffix ? <span className="px-1.5 py-0.5 bg-[#a78bfa]/25 border border-[#a78bfa]/40">FORCED AFFIX</span> : null}
                    {item.boss ? <span className="px-1.5 py-0.5 bg-[#ffd166]/25 border border-[#ffd166]/40">BOSS</span> : null}
                    {restrictedAbilityCount > 0 && <span className="px-1.5 py-0.5 bg-[#c084fc]/15 border border-[#c084fc]/20">{restrictedAbilityCount} ABILITIES BANNED</span>}
                    {restrictedWeaponCount > 0 && <span className="px-1.5 py-0.5 bg-[#c084fc]/15 border border-[#c084fc]/20">{restrictedWeaponCount} WEAPONS BANNED</span>}
                  </div>
                  <p className="pa-pixel mt-4 flex items-center gap-2 text-[7px] text-[#ffd166]/75"><Sparkles size={12}/> {itemDone ? `EMBLEM · CODE ${item.code}` : `REWARD · EMBLEM + ${item.code}`}</p>
                  {!itemAvailable && <span className="absolute inset-0 bg-[#05060d]/45"/>}
                </button>
              );
            })}
          </section>
          <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <p className="pa-pixel flex items-center gap-2 text-[7px] text-[#c6d2f2]/40"><Shield size={13}/> ALL FRAMES · OWNED WEAPONS · UNIQUE DEBUFFS · CHECKPOINTS · LIMITED LIVES</p>
            <p className="pa-pixel text-[7px] text-[#ffd166]">EMBLEMS {emblems.length} / {CHALLENGES.length}</p>
          </footer>
        </>
      )}
    </main>
  </div>;
}