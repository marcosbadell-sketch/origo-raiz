import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Dumbbell,
  Edit3,
  Film,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { EQUIPMENT_LABELS } from '../components/libraryMeta'
import { normalizeAvailableEquipment } from '../data/defaultProfiles'
import {
  EXERCISE_VIDEO_MANIFEST,
  listReadyPilotVideoAssets,
} from '../data/exerciseVideoManifest'
import {
  clearPilotVideoCache,
  downloadPilotVideosForOffline,
  getPilotVideoCacheStatus,
  type PilotVideoCacheStatus,
  type PilotVideoDownloadProgress,
} from '../utils/videoOfflineCache'
import {
  MAX_BACKUP_FILE_BYTES,
  MAX_PROFILE_NAME_LENGTH,
  parseAndValidateBackup,
  type BackupImportMode,
  type OrigoBackupPayload,
} from '../db/backup'
import {
  deleteEquipmentProfile,
  exportDatabaseBackup,
  importDatabaseBackup,
  origoDb,
  setDefaultProfile,
  upsertEquipmentProfile,
} from '../db/database'
import {
  EQUIPMENT_TYPES,
  type EquipmentType,
  type UserEquipmentProfile,
} from '../types/domain'
import { clearLiveSessionSnapshot } from '../utils/liveSessionStorage'

interface EquipmentBackupPageProps {
  profiles: readonly UserEquipmentProfile[]
  readOnlyMode: boolean
  onRefreshProfiles: () => Promise<void>
  onBackupReplaced?: () => void
}

interface EditorState {
  id?: string
  name: string
  equipment: EquipmentType[]
  isDefault: boolean
}

export function EquipmentBackupPage({
  profiles,
  readOnlyMode,
  onRefreshProfiles,
  onBackupReplaced,
}: EquipmentBackupPageProps) {
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [pendingBackup, setPendingBackup] = useState<{
    fileName: string
    payload: OrigoBackupPayload
  } | null>(null)
  const [importMode, setImportMode] = useState<BackupImportMode>('merge')
  const [backupErrors, setBackupErrors] = useState<string[]>([])
  const [backupSuccess, setBackupSuccess] = useState<string | null>(null)

  const readyPilotVideos = listReadyPilotVideoAssets()
  const [videoCacheStatus, setVideoCacheStatus] =
    useState<PilotVideoCacheStatus | null>(null)
  const [videoDownloadProgress, setVideoDownloadProgress] =
    useState<PilotVideoDownloadProgress | null>(null)
  const [videoCacheMessage, setVideoCacheMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void getPilotVideoCacheStatus(
      listReadyPilotVideoAssets(),
      import.meta.env.BASE_URL ?? '/',
    ).then((status) => {
      if (active) {
        setVideoCacheStatus(status)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const handleDownloadPilotVideos = async () => {
    setVideoCacheMessage(null)
    const assets = listReadyPilotVideoAssets()
    const result = await downloadPilotVideosForOffline(
      assets,
      import.meta.env.BASE_URL ?? '/',
      (progress) => setVideoDownloadProgress(progress),
    )
    setVideoDownloadProgress(null)
    const updated = await getPilotVideoCacheStatus(
      assets,
      import.meta.env.BASE_URL ?? '/',
    )
    setVideoCacheStatus(updated)
    setVideoCacheMessage(
      result.ok
        ? `Listo: ${result.downloaded} vídeo(s) guardados en el dispositivo para modo avión.`
        : (result.error ?? 'No se pudieron guardar todos los vídeos.'),
    )
  }

  const handleClearPilotVideos = async () => {
    setVideoCacheMessage(null)
    await clearPilotVideoCache()
    const updated = await getPilotVideoCacheStatus(
      listReadyPilotVideoAssets(),
      import.meta.env.BASE_URL ?? '/',
    )
    setVideoCacheStatus(updated)
    setVideoCacheMessage(
      'Caché local de vídeos vaciada. El respaldo SVG sigue disponible al 100 % offline.',
    )
  }

  const openCreateForm = () => {
    setProfileFeedback(null)
    setConfirmDeleteId(null)
    setEditor({
      name: '',
      equipment: ['none'],
      isDefault: false,
    })
  }

  const openEditForm = (profile: UserEquipmentProfile) => {
    setProfileFeedback(null)
    setConfirmDeleteId(null)
    setEditor({
      id: profile.id,
      name: profile.name,
      equipment: normalizeAvailableEquipment(profile.available_equipment),
      isDefault: profile.is_default,
    })
  }

  const toggleEquipmentItem = (item: EquipmentType) => {
    if (item === 'none' || !editor) return
    setEditor((prev) => {
      if (!prev) return prev
      const exists = prev.equipment.includes(item)
      const next = exists
        ? prev.equipment.filter((eq) => eq !== item)
        : [...prev.equipment, item]
      return { ...prev, equipment: normalizeAvailableEquipment(next) }
    })
  }

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!editor || readOnlyMode) return
    setProfileFeedback(null)

    const result = await upsertEquipmentProfile(origoDb, {
      id: editor.id,
      name: editor.name,
      available_equipment: editor.equipment,
      is_default: editor.isDefault,
    })

    if (!result.ok) {
      setProfileFeedback({ type: 'error', text: result.error })
      return
    }

    await onRefreshProfiles()
    setEditor(null)
    setProfileFeedback({
      type: 'success',
      text: `Perfil "${result.value.name}" guardado en IndexedDB.`,
    })
  }

  const handleActivateProfile = async (profileId: string) => {
    if (readOnlyMode) return
    setProfileFeedback(null)
    const result = await setDefaultProfile(origoDb, profileId)
    if (!result.ok) {
      setProfileFeedback({ type: 'error', text: result.error })
      return
    }
    await onRefreshProfiles()
    setProfileFeedback({
      type: 'success',
      text: `Perfil "${result.value.name}" activado por defecto.`,
    })
  }

  const handleConfirmDelete = async (profileId: string) => {
    if (readOnlyMode) return
    setProfileFeedback(null)
    const result = await deleteEquipmentProfile(origoDb, profileId)
    if (!result.ok) {
      setProfileFeedback({ type: 'error', text: result.error })
      setConfirmDeleteId(null)
      return
    }
    setConfirmDeleteId(null)
    if (editor?.id === profileId) {
      setEditor(null)
    }
    await onRefreshProfiles()
    setProfileFeedback({
      type: 'success',
      text: 'Perfil eliminado correctamente.',
    })
  }

  const handleExportJson = async () => {
    if (readOnlyMode) return
    setBackupErrors([])
    setBackupSuccess(null)

    try {
      const jsonString = await exportDatabaseBackup(origoDb)
      const dateStamp = new Date().toISOString().slice(0, 10)
      const blob = new Blob([jsonString], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `origo-backup-${dateStamp}.json`
      document.body.appendChild(anchor)
      anchor.click()
      document.body.removeChild(anchor)
      URL.revokeObjectURL(url)
      setBackupSuccess(
        `Copia exportada como origo-backup-${dateStamp}.json.`,
      )
    } catch {
      setBackupErrors(['No se pudo generar el archivo de copia de seguridad local.'])
    }
  }

  const handleSelectBackupFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setBackupErrors([])
    setBackupSuccess(null)
    setPendingBackup(null)

    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setBackupErrors([
        `El archivo "${file.name}" supera el límite de ${MAX_BACKUP_FILE_BYTES / (1024 * 1024)} MB.`,
      ])
      return
    }

    try {
      const text = await file.text()
      const validation = parseAndValidateBackup(text)
      if (!validation.ok) {
        setBackupErrors(validation.errors)
        return
      }
      setImportMode('merge')
      setPendingBackup({ fileName: file.name, payload: validation.payload })
    } catch {
      setBackupErrors(['No se pudo leer el archivo seleccionado.'])
    }
  }

  const handleConfirmImport = async () => {
    if (!pendingBackup || readOnlyMode) return
    setBackupErrors([])
    setBackupSuccess(null)

    const result = await importDatabaseBackup(
      origoDb,
      pendingBackup.payload,
      importMode,
    )
    if (!result.ok) {
      setBackupErrors(result.errors)
      return
    }

    if (result.mode === 'replace') {
      clearLiveSessionSnapshot()
      onBackupReplaced?.()
    }

    await onRefreshProfiles()
    setPendingBackup(null)
    setBackupSuccess(
      `Respaldo importado (${result.mode === 'replace' ? 'reemplazo total' : 'combinación por ID'}): ${result.counts.equipmentProfiles} perfiles, ${result.counts.bodyCheckIns} check-ins y ${result.counts.workoutSessions} sesiones.`,
    )
  }

  return (
    <div className="space-y-8">
      {readOnlyMode && (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-amber-500/60 bg-amber-950/40 p-4 text-sm text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>
            IndexedDB no está disponible en este navegador (modo privado estricto o cuota
            bloqueada). Los perfiles por defecto se muestran en solo lectura y las
            operaciones de guardado/respaldo están deshabilitadas.
          </p>
        </div>
      )}

      <section className="space-y-4 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-neutral-50">
              Gestor de Equipamiento Ancestral
            </h2>
            <p className="text-sm text-neutral-300">
              Define qué elementos tienes disponibles en cada entorno. El motor filtrará
              siempre el catálogo por tu perfil activo antes del semáforo de lesiones.
            </p>
          </div>
          <button
            type="button"
            disabled={readOnlyMode}
            onClick={openCreateForm}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-neutral-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nuevo perfil
          </button>
        </div>

        {profileFeedback && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold ${
              profileFeedback.type === 'success'
                ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                : 'border-rose-500/60 bg-rose-950/50 text-rose-200'
            }`}
          >
            {profileFeedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{profileFeedback.text}</span>
          </div>
        )}

        {editor && (
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-2xl border-2 border-amber-500/50 bg-neutral-950 p-4 sm:p-5"
          >
            <h3 className="text-base font-bold text-amber-300">
              {editor.id ? 'Editar perfil de equipamiento' : 'Crear nuevo perfil'}
            </h3>

            <label className="flex flex-col gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-400">
              Nombre del entorno (máx. {MAX_PROFILE_NAME_LENGTH} caracteres)
              <input
                type="text"
                required
                maxLength={MAX_PROFILE_NAME_LENGTH}
                value={editor.name}
                onChange={(event) =>
                  setEditor((prev) =>
                    prev ? { ...prev, name: event.target.value } : prev,
                  )
                }
                placeholder="Ej. Patio, Montaña, Gimnasio exterior..."
                className="min-h-11 rounded-xl border-2 border-neutral-700 bg-neutral-900 px-3.5 text-base font-medium text-neutral-50 focus:border-amber-400 focus:outline-none"
              />
            </label>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Equipamiento disponible
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {EQUIPMENT_TYPES.map((eq) => {
                  const selected = editor.equipment.includes(eq)
                  const locked = eq === 'none'
                  return (
                    <button
                      key={eq}
                      type="button"
                      disabled={locked}
                      aria-pressed={selected}
                      onClick={() => toggleEquipmentItem(eq)}
                      className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border-2 px-3.5 py-2 text-left text-sm font-semibold transition-colors ${
                        selected
                          ? 'border-emerald-400 bg-emerald-950/50 text-emerald-100'
                          : 'border-neutral-800 bg-neutral-900 text-neutral-300 hover:border-neutral-600'
                      } ${locked ? 'cursor-not-allowed opacity-90' : ''}`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Dumbbell className="h-4 w-4 text-amber-400" aria-hidden="true" />
                        {EQUIPMENT_LABELS[eq]}
                      </span>
                      <span className="text-xs font-bold">
                        {locked ? 'Siempre incluido' : selected ? 'Activo' : 'No'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-semibold text-neutral-200">
              <input
                type="checkbox"
                checked={editor.isDefault}
                onChange={(event) =>
                  setEditor((prev) =>
                    prev ? { ...prev, isDefault: event.target.checked } : prev,
                  )
                }
                className="h-5 w-5 accent-amber-400"
              />
              Activar este perfil como predeterminado
            </label>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-neutral-950 hover:bg-amber-300"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Guardar perfil
              </button>
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="inline-flex min-h-11 items-center rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-neutral-200 hover:border-neutral-500"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {profiles.map((profile) => {
            const isDeleting = confirmDeleteId === profile.id
            const canDelete = profiles.length > 1 && !readOnlyMode

            return (
              <article
                key={profile.id}
                className={`flex flex-col justify-between gap-4 rounded-2xl border-2 p-4 ${
                  profile.is_default
                    ? 'border-emerald-400 bg-emerald-950/20'
                    : 'border-neutral-800 bg-neutral-950'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-bold text-neutral-50">
                      {profile.name}
                    </h3>
                    {profile.is_default && (
                      <span className="rounded-full border border-emerald-400/60 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
                        Perfil activo
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {profile.available_equipment.map((eq) => (
                      <span
                        key={eq}
                        className="rounded-md border border-neutral-700 bg-neutral-900 px-2 py-1 text-xs font-medium text-neutral-200"
                      >
                        {EQUIPMENT_LABELS[eq]}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-neutral-800 pt-3">
                  {!profile.is_default && (
                    <button
                      type="button"
                      disabled={readOnlyMode}
                      onClick={() => handleActivateProfile(profile.id)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-sm font-bold text-neutral-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Usar como activo
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={readOnlyMode}
                    onClick={() => openEditForm(profile)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-2 text-sm font-semibold text-neutral-100 hover:border-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Edit3 className="h-4 w-4" aria-hidden="true" />
                    Editar
                  </button>

                  {isDeleting ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(profile.id)}
                        className="inline-flex min-h-11 items-center rounded-xl bg-rose-500 px-3.5 py-2 text-sm font-bold text-neutral-950 hover:bg-rose-400"
                      >
                        Confirmar borrado
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex min-h-11 items-center rounded-xl border border-neutral-700 px-3 py-2 text-sm font-semibold text-neutral-200"
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canDelete}
                      title={
                        profiles.length <= 1
                          ? 'Debe existir al menos un perfil activo'
                          : 'Eliminar perfil'
                      }
                      onClick={() => setConfirmDeleteId(profile.id)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm font-semibold text-rose-300 hover:border-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Eliminar
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-6">
        <div>
          <h2 className="text-xl font-bold text-neutral-50">
            Copia de Seguridad Local (JSON)
          </h2>
          <p className="mt-1 text-sm text-neutral-300">
            Todos tus perfiles, check-ins y sesiones viven únicamente en este dispositivo.
            Exporta una copia periódicamente para proteger tus datos si limpias el
            navegador o cambias de teléfono.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={readOnlyMode}
            onClick={handleExportJson}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-neutral-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Exportar copia JSON
          </button>

          <button
            type="button"
            disabled={readOnlyMode}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-neutral-600 bg-neutral-950 px-5 py-2.5 text-sm font-bold text-neutral-100 hover:border-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Importar copia JSON
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleSelectBackupFile}
            className="hidden"
          />
        </div>

        {backupSuccess && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-950/50 px-4 py-3 text-sm font-semibold text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{backupSuccess}</span>
          </div>
        )}

        {backupErrors.length > 0 && (
          <div
            role="alert"
            className="space-y-2 rounded-xl border-2 border-rose-500/60 bg-rose-950/40 p-4 text-sm text-rose-200"
          >
            <p className="font-bold">
              Archivo rechazado — no se modificó ningún dato local:
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs">
              {backupErrors.map((err, idx) => (
                <li key={`backup-err-${idx}`}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {pendingBackup && (
          <div className="space-y-4 rounded-2xl border-2 border-amber-400 bg-neutral-950 p-4 sm:p-5">
            <div>
              <h3 className="text-base font-bold text-amber-300">
                Vista previa de respaldo válido: {pendingBackup.fileName}
              </h3>
              <p className="mt-1 text-xs text-neutral-400">
                Exportado el {pendingBackup.payload.exported_at} · Esquema v
                {pendingBackup.payload.schema_version}
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2.5">
                  <p className="text-lg font-black text-neutral-50">
                    {pendingBackup.payload.data.equipmentProfiles.length}
                  </p>
                  <p className="text-xs text-neutral-400">Perfiles</p>
                </div>
                <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2.5">
                  <p className="text-lg font-black text-neutral-50">
                    {pendingBackup.payload.data.bodyCheckIns.length}
                  </p>
                  <p className="text-xs text-neutral-400">Check-ins</p>
                </div>
                <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2.5">
                  <p className="text-lg font-black text-neutral-50">
                    {pendingBackup.payload.data.workoutSessions.length}
                  </p>
                  <p className="text-xs text-neutral-400">Sesiones</p>
                </div>
              </div>
            </div>

            <fieldset className="space-y-2.5">
              <legend className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Modo de importación
              </legend>

              <label
                className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border-2 p-3 ${
                  importMode === 'merge'
                    ? 'border-emerald-400 bg-emerald-950/30'
                    : 'border-neutral-800 bg-neutral-900'
                }`}
              >
                <input
                  type="radio"
                  name="backup-import-mode"
                  value="merge"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                  className="mt-1 h-4 w-4 accent-emerald-400"
                />
                <span className="text-sm">
                  <strong className="block text-neutral-50">
                    Combinar por ID (merge)
                  </strong>
                  <span className="text-xs text-neutral-300">
                    Conserva registros locales con ID distinto. Aviso: si un ID existe en
                    ambos lados, el archivo importado sobrescribe al local sin comparar
                    fechas.
                  </span>
                </span>
              </label>

              <label
                className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border-2 p-3 ${
                  importMode === 'replace'
                    ? 'border-rose-400 bg-rose-950/30'
                    : 'border-neutral-800 bg-neutral-900'
                }`}
              >
                <input
                  type="radio"
                  name="backup-import-mode"
                  value="replace"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                  className="mt-1 h-4 w-4 accent-rose-400"
                />
                <span className="text-sm">
                  <strong className="block text-neutral-50">
                    Reemplazar toda la base local (replace)
                  </strong>
                  <span className="text-xs text-rose-200">
                    Vacía las tres tablas locales y restaura exactamente esta instantánea.
                    Se perderán los registros locales que no figuren en este archivo.
                  </span>
                </span>
              </label>
            </fieldset>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleConfirmImport}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-neutral-950 hover:bg-amber-300"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Confirmar importación
              </button>
              <button
                type="button"
                onClick={() => setPendingBackup(null)}
                className="inline-flex min-h-11 items-center rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-neutral-200"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-2xl border-2 border-neutral-800 bg-neutral-900 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sky-300">
              <Film className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-lg font-bold text-neutral-50">
                Vídeos del Piloto (Modo Avión / Offline)
              </h2>
            </div>
            <p className="text-sm text-neutral-300">
              Los vídeos técnicos no bloquean la instalación PWA: se cachean bajo demanda y
              cuentan siempre con respaldo inmediato del esquema SVG sin conexión.
            </p>
          </div>
          <span className="rounded-full border border-neutral-700 bg-neutral-950 px-3 py-1 text-xs font-bold text-amber-300">
            {readyPilotVideos.length}/{EXERCISE_VIDEO_MANIFEST.length} clips listos
          </span>
        </div>

        {readyPilotVideos.length === 0 ? (
          <div className="rounded-xl border border-neutral-800 bg-neutral-950/70 p-3.5 text-xs leading-relaxed text-neutral-300">
            Reproductor híbrido en 2 fases (3 s por paso → ritmo real 1×) y caché local
            preparados para los {EXERCISE_VIDEO_MANIFEST.length} ejercicios del piloto con
            Google Flow. Mientras se incorporan los clips renderizados en{' '}
            <code className="font-mono text-amber-300">public/videos/pilot/</code>, toda la
            app opera con las guías de precisión y el motor SVG en modo 2 fases.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-800 bg-neutral-950/70 px-3.5 py-2.5 text-xs text-neutral-200">
              <span>
                Guardados en caché offline:{' '}
                <strong className="text-emerald-300">
                  {videoCacheStatus?.cachedCount ?? 0} / {readyPilotVideos.length}
                </strong>
              </span>
              <span className="text-neutral-400">
                Peso estimado:{' '}
                {((videoCacheStatus?.totalEstimatedKb ?? 0) / 1024).toFixed(1)} MB
              </span>
            </div>

            {videoDownloadProgress && (
              <p role="status" className="text-xs font-semibold text-amber-300">
                Descargando para modo avión: {videoDownloadProgress.completed} /{' '}
                {videoDownloadProgress.total}…
              </p>
            )}

            {videoCacheMessage && (
              <p role="status" className="text-xs font-medium text-emerald-300">
                {videoCacheMessage}
              </p>
            )}

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={videoDownloadProgress !== null}
                onClick={() => void handleDownloadPilotVideos()}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-neutral-950 hover:bg-amber-300 disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Descargar vídeos del piloto offline
              </button>
              <button
                type="button"
                disabled={
                  videoDownloadProgress !== null ||
                  (videoCacheStatus?.cachedCount ?? 0) === 0
                }
                onClick={() => void handleClearPilotVideos()}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-2 text-sm font-semibold text-neutral-200 hover:border-rose-400 disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Vaciar caché de vídeos
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
