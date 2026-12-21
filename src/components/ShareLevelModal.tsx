import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Layers,
  Link2,
  Lock,
  LogIn,
  LogOut,
  Map as MapIcon,
  Play,
  RefreshCw,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { signInWithGoogle, signOutAccount, subscribeAuth } from '../game/firebase';
import { useLang } from '../game/i18n';
import {
  detectShareCodeKind,
  formatShareCode,
  formatWorldCode,
  normalizeShareCode,
  type SharedLevelSummary,
  type SharedVisibility,
  type SharedWorldSummary,
} from '../game/shareCode';
import {
  deleteSharedLevel,
  describeFirebaseError,
  fetchSharedLevelByCode,
  listPublicSharedLevels,
  publishSharedLevel,
} from '../game/sharedLevelsApi';
import {
  deleteSharedWorld,
  fetchSharedWorldByCode,
  listPublicSharedWorlds,
  publishSharedWorld,
} from '../game/sharedWorldsApi';
import { ZONES, type LevelData, type WorldData } from '../game/types';
import type { User } from 'firebase/auth';

interface ShareLevelModalProps {
  /** Present when opened from the Level Editor so the creator can publish their current room. */
  levelToPublish?: LevelData;
  /** Present when editing a multi-room world so the creator can publish the full world. */
  worldToPublish?: WorldData;
  defaultPublishTarget?: 'level' | 'world';
  initialTab?: 'load' | 'publish' | 'browse';
  onPlayLevel: (level: LevelData, code: string) => void;
  onImportToEditor?: (level: LevelData, code: string) => void;
  onPlayWorld?: (world: WorldData, code: string) => void;
  onImportWorldToEditor?: (world: WorldData, code: string) => void;
  onClose: () => void;
}

export const ShareLevelModal: React.FC<ShareLevelModalProps> = ({
  levelToPublish,
  worldToPublish,
  defaultPublishTarget,
  initialTab,
  onPlayLevel,
  onImportToEditor,
  onPlayWorld,
  onImportWorldToEditor,
  onClose,
}) => {
  const lang = useLang();
  const fr = lang === 'fr';

  const canPublishLevel = Boolean(levelToPublish);
  const canPublishWorld = Boolean(worldToPublish && worldToPublish.rooms.length > 0);
  const canPublish = canPublishLevel || canPublishWorld;

  const [tab, setTab] = useState<'load' | 'publish' | 'browse'>(
    initialTab ?? (canPublish ? 'publish' : 'load')
  );
  const [publishTarget, setPublishTarget] = useState<'level' | 'world'>(() => {
    if (defaultPublishTarget === 'world' && canPublishWorld) return 'world';
    if (defaultPublishTarget === 'level' && canPublishLevel) return 'level';
    return canPublishWorld && !canPublishLevel ? 'world' : 'level';
  });
  const [galleryKind, setGalleryKind] = useState<'levels' | 'worlds'>(
    defaultPublishTarget === 'world' ? 'worlds' : 'levels'
  );

  const [user, setUser] = useState<User | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [visibility, setVisibility] = useState<SharedVisibility>('public');
  const [authorName, setAuthorName] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [publishedLevelCode, setPublishedLevelCode] = useState<string | null>(null);
  const [publishedWorldCode, setPublishedWorldCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [publicLevels, setPublicLevels] = useState<SharedLevelSummary[]>([]);
  const [publicWorlds, setPublicWorlds] = useState<SharedWorldSummary[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  const activePublishedCode = publishTarget === 'world' ? publishedWorldCode : publishedLevelCode;

  useEffect(() => {
    const unsub = subscribeAuth((u) => {
      setUser(u);
      if (u?.displayName) {
        setAuthorName((prev) => prev || u.displayName!.slice(0, 40));
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const loadGallery = async () => {
    setLoadingList(true);
    setError(null);
    try {
      const [levels, worlds] = await Promise.all([
        listPublicSharedLevels(24),
        listPublicSharedWorlds(24),
      ]);
      setPublicLevels(levels);
      setPublicWorlds(worlds);
    } catch (err) {
      setError(describeFirebaseError(err, fr));
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (tab === 'browse') void loadGallery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const handleSignIn = async () => {
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(describeFirebaseError(err, fr));
    }
  };

  const handlePublish = async () => {
    if (!user) {
      setError(fr ? 'Connecte-toi avec Google pour publier un code.' : 'Sign in with Google to publish a code.');
      return;
    }
    setBusy(true);
    setError(null);
    setUploadProgress(null);
    try {
      if (publishTarget === 'world' && worldToPublish) {
        const res = await publishSharedWorld(worldToPublish, {
          authorName: authorName.trim() || user.displayName || 'Pilote',
          visibility,
          existingCode: publishedWorldCode ?? undefined,
          onProgress: (done, total) => setUploadProgress({ done, total }),
        });
        setPublishedWorldCode(res.formattedCode);
      } else if (levelToPublish) {
        const res = await publishSharedLevel(levelToPublish, {
          authorName: authorName.trim() || user.displayName || 'Pilote',
          visibility,
          existingCode: publishedLevelCode ?? undefined,
        });
        setPublishedLevelCode(res.formattedCode);
      }
    } catch (err) {
      setError(describeFirebaseError(err, fr));
    } finally {
      setBusy(false);
      setUploadProgress(null);
    }
  };

  const handleCopyCode = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures inside restricted iframes
    }
  };

  const handleLoadWorldCode = async (rawCode: string, openInEditor = false) => {
    const clean = normalizeShareCode(rawCode);
    if (clean.length !== 6) {
      setError(fr ? 'Entre un code valide de 6 caractères (ex: GW-A4K8M2).' : 'Enter a valid 6-character code (e.g. GW-A4K8M2).');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetchSharedWorldByCode(clean);
      if (!res.ok) {
        setError(
          res.error === 'not_found'
            ? fr ? `Aucun monde trouvé pour ${formatWorldCode(clean)}.` : `No world found for ${formatWorldCode(clean)}.`
            : fr ? 'Code invalide ou monde corrompu.' : 'Invalid code or corrupted world.'
        );
        return;
      }
      const formatted = formatWorldCode(clean);
      if (openInEditor && onImportWorldToEditor) {
        onImportWorldToEditor(res.world, formatted);
        onClose();
        return;
      }
      if (onPlayWorld) {
        onPlayWorld(res.world, formatted);
        onClose();
        return;
      }
      // Fallback: launch starting room as standalone if parent didn't wire onPlayWorld
      const startRoom = res.world.rooms.find((r) => r.level.id === res.world.startRoomId) ?? res.world.rooms[0];
      if (startRoom) {
        onPlayLevel(startRoom.level, formatted);
        onClose();
      }
    } catch (err) {
      setError(describeFirebaseError(err, fr));
    } finally {
      setBusy(false);
    }
  };

  const handleLoadCode = async (targetCode: string, openInEditor = false, forcedKind?: 'level' | 'world') => {
    const kind = forcedKind ?? detectShareCodeKind(targetCode);
    const clean = normalizeShareCode(targetCode);
    if (clean.length !== 6) {
      setError(
        fr
          ? 'Entre un code valide de 6 caractères (GP-XXXXXX ou GW-XXXXXX).'
          : 'Enter a valid 6-character code (GP-XXXXXX or GW-XXXXXX).'
      );
      return;
    }
    if (kind === 'world') {
      await handleLoadWorldCode(clean, openInEditor);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetchSharedLevelByCode(clean);
      if (!res.ok) {
        // If user omitted the GP-/GW- prefix, transparently check sharedWorlds too!
        if (res.error === 'not_found' && kind === 'unknown') {
          const wRes = await fetchSharedWorldByCode(clean);
          if (wRes.ok) {
            const formattedW = formatWorldCode(clean);
            if (openInEditor && onImportWorldToEditor) {
              onImportWorldToEditor(wRes.world, formattedW);
            } else if (onPlayWorld) {
              onPlayWorld(wRes.world, formattedW);
            } else {
              const startRoom = wRes.world.rooms.find((r) => r.level.id === wRes.world.startRoomId) ?? wRes.world.rooms[0];
              if (startRoom) onPlayLevel(startRoom.level, formattedW);
            }
            onClose();
            return;
          }
        }
        setError(
          res.error === 'not_found'
            ? fr ? `Aucun niveau ou monde trouvé pour ${clean}.` : `No level or world found for ${clean}.`
            : fr ? 'Code invalide ou niveau corrompu.' : 'Invalid code or corrupted level.'
        );
        return;
      }
      if (openInEditor && onImportToEditor) {
        onImportToEditor(res.level, formatShareCode(clean));
      } else {
        onPlayLevel(res.level, formatShareCode(clean));
      }
      onClose();
    } catch (err) {
      setError(describeFirebaseError(err, fr));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteLevel = async (code: string) => {
    try {
      await deleteSharedLevel(code);
      setPublicLevels((prev) => prev.filter((l) => l.code !== code));
    } catch (err) {
      setError(describeFirebaseError(err, fr));
    }
  };

  const handleDeleteWorld = async (code: string) => {
    try {
      await deleteSharedWorld(code);
      setPublicWorlds((prev) => prev.filter((w) => w.code !== code));
    } catch (err) {
      setError(describeFirebaseError(err, fr));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050814]/90 p-4 pointer-events-auto animate-gp-backdrop-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={fr ? 'Codes de partage & Communauté' : 'Share Codes & Community'}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl bg-[#0d132b] border border-[#4b59a5] shadow-[0_24px_72px_rgba(2,4,14,0.94)] overflow-hidden animate-gp-modal-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#25305c] shrink-0">
          <div className="flex items-center gap-3">
            <Share2 className="w-5 h-5 text-[#8affc8]" />
            <div>
              <h2 className="font-display text-lg font-bold text-white tracking-wide">
                {fr ? 'Partage & Communauté' : 'Share & Community'}
              </h2>
              <p className="text-xs text-[#95a8d4]">
                {fr
                  ? 'Publie ou charge une salle (GP) ou un monde complet (GW) par code court'
                  : 'Publish or load any room (GP) or full multi-room world (GW) by short code'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={fr ? 'Fermer' : 'Close'}
            className="w-8 h-8 flex items-center justify-center rounded-md bg-[#161e40] border border-[#323e73] text-[#c2d2f4] hover:border-[#8affc8] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 px-6 py-3 bg-[#090d1f] border-b border-[#202a52] shrink-0">
          <button
            type="button"
            onClick={() => { setTab('load'); setError(null); }}
            className={`px-3 py-1.5 rounded-md text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${
              tab === 'load' ? 'bg-[#8affc8] text-[#07131e]' : 'bg-[#121936] text-[#a9bbe3] hover:text-white'
            }`}
          >
            <Link2 className="w-3.5 h-3.5 inline mr-1.5" />
            {fr ? 'Charger un code' : 'Load Code'}
          </button>
          <button
            type="button"
            onClick={() => { setTab('browse'); setError(null); }}
            className={`px-3 py-1.5 rounded-md text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${
              tab === 'browse' ? 'bg-[#57d2ff] text-[#07131e]' : 'bg-[#121936] text-[#a9bbe3] hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5 inline mr-1.5" />
            {fr ? 'Galerie' : 'Community'}
          </button>
          {canPublish && (
            <button
              type="button"
              onClick={() => { setTab('publish'); setError(null); }}
              className={`px-3 py-1.5 rounded-md text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${
                tab === 'publish' ? 'bg-[#facc15] text-[#07131e]' : 'bg-[#121936] text-[#a9bbe3] hover:text-white'
              }`}
            >
              <Upload className="w-3.5 h-3.5 inline mr-1.5" />
              {fr ? 'Publier' : 'Publish'}
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto gp-scroll p-6 space-y-4">
          {tab === 'load' && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#090d1f] border border-[#25305c] space-y-3">
                <label className="block text-xs font-mono-tabular uppercase tracking-wider text-[#9db0dc]">
                  {fr ? 'Code de salle (GP-XXXXXX) ou de monde (GW-XXXXXX)' : 'Room code (GP-XXXXXX) or world code (GW-XXXXXX)'}
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => {
                      setCodeInput(e.target.value.toUpperCase());
                      setError(null);
                    }}
                    placeholder="GP-XXXXXX / GW-XXXXXX"
                    maxLength={10}
                    className="flex-1 min-w-[200px] h-11 px-3.5 rounded-lg bg-[#070b1a] border border-[#323e73] text-white font-mono-tabular text-base tracking-widest uppercase focus:outline-none focus:border-[#8affc8]"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleLoadCode(codeInput, false)}
                    className="h-11 px-5 rounded-lg bg-[#8affc8] text-[#07131e] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#a6ffd6] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {fr ? 'Jouer' : 'Play'}
                  </button>
                  {(onImportToEditor || onImportWorldToEditor) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleLoadCode(codeInput, true)}
                      className="h-11 px-4 rounded-lg bg-[#141e40] border border-[#4b59a5] text-white font-display font-semibold text-xs uppercase tracking-wider hover:border-[#57d2ff] cursor-pointer disabled:opacity-50"
                    >
                      {fr ? 'Éditer' : 'Edit'}
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-[#8ea1cf]">
                {fr
                  ? 'Aucun compte requis pour jouer un niveau ou un monde partagé. Les codes GP ouvrent une salle unique, les codes GW lancent un monde entier continu.'
                  : 'No account needed to play shared levels or worlds. GP codes open a single room, GW codes launch an entire continuous world.'}
              </p>
            </div>
          )}

          {tab === 'publish' && canPublish && (
            <div className="space-y-4">
              {canPublishLevel && canPublishWorld && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => { setPublishTarget('level'); setError(null); setCopied(false); }}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                      publishTarget === 'level'
                        ? 'bg-[#14203f] border-[#8affc8] text-white'
                        : 'bg-[#090d1f] border-[#25305c] text-[#9eb1dc] hover:border-[#4b59a5]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider">
                      <Layers className="w-4 h-4 text-[#8affc8]" />
                      {fr ? 'Cette salle (GP)' : 'This room (GP)'}
                    </div>
                    <div className="text-[11px] text-[#8ea1cf] mt-1 truncate">
                      {levelToPublish?.name}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setPublishTarget('world'); setError(null); setCopied(false); }}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                      publishTarget === 'world'
                        ? 'bg-[#191d42] border-[#facc15] text-white'
                        : 'bg-[#090d1f] border-[#25305c] text-[#9eb1dc] hover:border-[#4b59a5]'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider">
                      <MapIcon className="w-4 h-4 text-[#facc15]" />
                      {fr ? 'Tout le monde (GW)' : 'Whole world (GW)'}
                    </div>
                    <div className="text-[11px] text-[#8ea1cf] mt-1 truncate">
                      {worldToPublish?.name} · {worldToPublish?.rooms.length} {fr ? 'salles' : 'rooms'}
                    </div>
                  </button>
                </div>
              )}

              {!user ? (
                <div className="p-5 rounded-lg bg-[#090d1f] border border-[#2d3869] text-center space-y-3">
                  <p className="text-sm text-[#dbe6ff]">
                    {publishTarget === 'world'
                      ? fr
                        ? 'Connecte-toi avec Google pour publier ce monde complet dans la communauté.'
                        : 'Sign in with Google to publish this full world to the community.'
                      : fr
                        ? 'Connecte-toi avec Google pour publier cette salle et obtenir ton code permanent.'
                        : 'Sign in with Google to publish this level and generate a permanent share code.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleSignIn()}
                    className="h-10 px-5 rounded-lg bg-[#8affc8] text-[#07131e] font-display font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 hover:bg-[#a6ffd6] cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    {fr ? 'Connexion Google' : 'Sign in with Google'}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#090d1f] border border-[#25305c] text-xs">
                    <span className="text-[#9eb1dc]">
                      {fr ? 'Connecté :' : 'Signed in:'}{' '}
                      <strong className="text-white">{user.displayName || user.email}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => void signOutAccount()}
                      className="inline-flex items-center gap-1 text-[#9eb1dc] hover:text-white cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> {fr ? 'Sortir' : 'Sign out'}
                    </button>
                  </div>

                  <div className="p-4 rounded-lg bg-[#090d1f] border border-[#25305c] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display font-bold text-white truncate">
                          {publishTarget === 'world' && worldToPublish ? worldToPublish.name : levelToPublish?.name}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#8ea1cf]">
                          {publishTarget === 'world' && worldToPublish
                            ? `${worldToPublish.rooms.length} ${fr ? 'salles' : 'rooms'} · ${worldToPublish.cutscenes.length} ${fr ? 'cinématiques' : 'cutscenes'}`
                            : levelToPublish
                              ? `${levelToPublish.cols}×${levelToPublish.rows} · ${ZONES[levelToPublish.zone]?.name}`
                              : ''}
                        </div>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setVisibility('public')}
                          className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular border cursor-pointer inline-flex items-center gap-1 ${
                            visibility === 'public'
                              ? 'bg-[#13293f] border-[#57d2ff] text-[#57d2ff]'
                              : 'bg-[#0e142d] border-[#293464] text-[#8ea1cf]'
                          }`}
                        >
                          <Globe className="w-3 h-3" /> {fr ? 'Public' : 'Public'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setVisibility('unlisted')}
                          className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular border cursor-pointer inline-flex items-center gap-1 ${
                            visibility === 'unlisted'
                              ? 'bg-[#2a1a42] border-[#c08bff] text-[#c08bff]'
                              : 'bg-[#0e142d] border-[#293464] text-[#8ea1cf]'
                          }`}
                        >
                          <Lock className="w-3 h-3" /> {fr ? 'Sur code' : 'Unlisted'}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono-tabular uppercase tracking-wider text-[#9db0dc] mb-1">
                        {fr ? 'Nom de créateur' : 'Creator name'}
                      </label>
                      <input
                        type="text"
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value.slice(0, 40))}
                        maxLength={40}
                        placeholder="Pilote"
                        className="w-full h-9 px-3 rounded-md bg-[#070b1a] border border-[#323e73] text-sm text-white focus:outline-none focus:border-[#8affc8]"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handlePublish()}
                      className="w-full h-10 rounded-lg bg-[#facc15] text-[#07131e] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#fde047] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4" />
                      {busy
                        ? uploadProgress
                          ? fr
                            ? `Envoi ${uploadProgress.done}/${uploadProgress.total} salles...`
                            : `Uploading ${uploadProgress.done}/${uploadProgress.total} rooms...`
                          : fr ? 'Publication...' : 'Publishing...'
                        : activePublishedCode
                          ? fr ? 'Mettre à jour ce code' : 'Update this code'
                          : publishTarget === 'world'
                            ? fr ? 'Publier le monde dans la communauté' : 'Publish World to Community'
                            : fr ? 'Publier cette salle' : 'Publish Room'}
                    </button>

                    {uploadProgress && (
                      <div className="h-1.5 w-full rounded bg-[#141e40] overflow-hidden">
                        <div
                          className="h-full bg-[#8affc8] transition-all duration-150"
                          style={{ width: `${Math.round((uploadProgress.done / Math.max(1, uploadProgress.total)) * 100)}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {activePublishedCode && (
                    <div className="p-4 rounded-lg bg-[#10262a] border border-[#8affc8] flex items-center justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#8affc8]">
                          {publishTarget === 'world'
                            ? fr ? 'Monde publié !' : 'World published!'
                            : fr ? 'Salle publiée !' : 'Room published!'}
                        </div>
                        <div className="text-2xl font-mono-tabular font-bold tracking-widest text-white">
                          {activePublishedCode}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode(activePublishedCode)}
                        className="h-9 px-3.5 rounded-md bg-[#8affc8] text-[#07131e] font-display font-bold text-xs uppercase inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        {copied ? (fr ? 'Copié' : 'Copied') : fr ? 'Copier' : 'Copy'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'browse' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGalleryKind('worlds')}
                    className={`px-2.5 py-1 rounded text-[11px] font-display font-bold uppercase tracking-wider border cursor-pointer inline-flex items-center gap-1.5 ${
                      galleryKind === 'worlds'
                        ? 'bg-[#2a210d] border-[#facc15] text-[#ffe784]'
                        : 'bg-[#0e142d] border-[#293464] text-[#9eb1dc] hover:text-white'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5" />
                    {fr ? 'Mondes' : 'Worlds'} ({publicWorlds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setGalleryKind('levels')}
                    className={`px-2.5 py-1 rounded text-[11px] font-display font-bold uppercase tracking-wider border cursor-pointer inline-flex items-center gap-1.5 ${
                      galleryKind === 'levels'
                        ? 'bg-[#13293f] border-[#57d2ff] text-[#57d2ff]'
                        : 'bg-[#0e142d] border-[#293464] text-[#9eb1dc] hover:text-white'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    {fr ? 'Salles' : 'Rooms'} ({publicLevels.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void loadGallery()}
                  className="inline-flex items-center gap-1 text-xs text-[#57d2ff] hover:text-white cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                  {fr ? 'Actualiser' : 'Refresh'}
                </button>
              </div>

              {loadingList ? (
                <div className="py-10 text-center text-xs text-[#8ea1cf]">
                  {fr ? 'Chargement...' : 'Loading...'}
                </div>
              ) : galleryKind === 'worlds' ? (
                publicWorlds.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#8ea1cf] border border-dashed border-[#2b376b] rounded-lg">
                    {fr
                      ? 'Aucun monde public pour le moment. Publie le premier depuis l’éditeur ou l’Atlas !'
                      : 'No public worlds yet. Publish the first from the editor or Atlas!'}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {publicWorlds.map((item) => (
                      <div
                        key={item.code}
                        className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-[#090d1f] border border-[#25305c] hover:border-[#facc15]/70"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-sm text-white truncate">{item.name}</span>
                            <span className="px-1.5 py-0.5 rounded bg-[#2a210d] border border-[#facc15]/40 text-[10px] font-mono-tabular text-[#ffe784]">
                              {formatWorldCode(item.code)}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono-tabular text-[#8ea1cf] mt-0.5">
                            {item.authorName} · {item.roomCount} {fr ? 'salles' : 'rooms'} · {ZONES[item.startZone]?.name} · {item.plays}{' '}
                            {fr ? 'parties' : 'plays'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleLoadCode(item.code, false, 'world')}
                            className="h-8 px-3 rounded bg-[#facc15] text-[#07131e] font-display font-bold text-[11px] uppercase inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" /> {fr ? 'Jouer' : 'Play'}
                          </button>
                          {onImportWorldToEditor && (
                            <button
                              type="button"
                              onClick={() => void handleLoadCode(item.code, true, 'world')}
                              className="h-8 px-2.5 rounded bg-[#141e40] border border-[#323e73] text-[#c2d2f4] text-[11px] uppercase hover:text-white cursor-pointer"
                            >
                              {fr ? 'Cloner' : 'Clone'}
                            </button>
                          )}
                          {user && item.ownerUid === user.uid && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteWorld(item.code)}
                              title={fr ? 'Supprimer' : 'Delete'}
                              className="h-8 w-8 rounded border border-[#4a2b3d] text-[#f472b6] hover:border-[#ff4b6e] hover:text-[#ff4b6e] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : publicLevels.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#8ea1cf] border border-dashed border-[#2b376b] rounded-lg">
                  {fr
                    ? 'Aucune salle publique pour le moment. Publie la première depuis l’éditeur !'
                    : 'No public rooms yet. Publish the first from the editor!'}
                </div>
              ) : (
                <div className="space-y-2">
                  {publicLevels.map((item) => (
                    <div
                      key={item.code}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-[#090d1f] border border-[#25305c] hover:border-[#57d2ff]/70"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-sm text-white truncate">{item.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-[#141f44] text-[10px] font-mono-tabular text-[#8affc8]">
                            {formatShareCode(item.code)}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#8ea1cf] mt-0.5">
                          {item.authorName} · {item.cols}×{item.rows} · {ZONES[item.zone]?.name} · {item.plays}{' '}
                          {fr ? 'parties' : 'plays'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleLoadCode(item.code, false, 'level')}
                          className="h-8 px-3 rounded bg-[#8affc8] text-[#07131e] font-display font-bold text-[11px] uppercase inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" /> {fr ? 'Jouer' : 'Play'}
                        </button>
                        {onImportToEditor && (
                          <button
                            type="button"
                            onClick={() => void handleLoadCode(item.code, true, 'level')}
                            className="h-8 px-2.5 rounded bg-[#141e40] border border-[#323e73] text-[#c2d2f4] text-[11px] uppercase hover:text-white cursor-pointer"
                          >
                            {fr ? 'Éditer' : 'Edit'}
                          </button>
                        )}
                        {user && item.ownerUid === user.uid && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteLevel(item.code)}
                            title={fr ? 'Supprimer' : 'Delete'}
                            className="h-8 w-8 rounded border border-[#4a2b3d] text-[#f472b6] hover:border-[#ff4b6e] hover:text-[#ff4b6e] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-[#2e1222] border border-[#ff4b6e]/70 text-xs text-[#ffb3c6]">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
