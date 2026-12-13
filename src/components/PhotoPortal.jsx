import { useRef, useState } from 'react'
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Link2,
  Mail,
  Save,
  Star,
  Trash2,
  Upload,
} from 'lucide-react'
import { db } from '@/firebase'
import {
  CATEGORY_STYLES,
  CONNECTED_GMAIL,
  buildGmailComposeUrl,
  compressImageFile,
  estimatePhotosBytes,
  formatBytes,
  formatDate,
  getPhotoImageClass,
  notifyConnectedGmail,
} from '@/lib/noticeHelpers'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const MAX_INLINE_BYTES = 720 * 1024 // keep Firestore notice doc comfortably under 1 MB

export function NoticePhotoUploader({ photos = [], onChange, disabled = false }) {
  const fileInputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  const inlineBytes = estimatePhotosBytes(photos.filter((p) => !p.isExternal))

  async function processFiles(fileList) {
    if (!fileList || fileList.length === 0) return
    setError('')
    setProcessing(true)
    try {
      const next = [...photos]
      for (const file of Array.from(fileList)) {
        if (next.length >= 6) {
          setError('Maximum 6 photos can be attached to a single notice.')
          break
        }
        const compressed = await compressImageFile(file)
        const nextBytes = estimatePhotosBytes(
          [...next, compressed].filter((p) => !p.isExternal)
        )
        if (nextBytes > MAX_INLINE_BYTES) {
          setError(
            'Photo size limit reached for this notice. Remove a photo or paste an image URL instead.'
          )
          break
        }
        next.push(compressed)
      }
      onChange(next)
    } catch (err) {
      setError(err?.message || 'Could not process the selected photo.')
    }
    setProcessing(false)
  }

  function handleAddUrl() {
    setError('')
    const trimmed = urlInput.trim()
    if (!trimmed) return
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      setError('Please enter a valid image URL starting with http:// or https://')
      return
    }
    if (photos.length >= 6) {
      setError('Maximum 6 photos can be attached to a single notice.')
      return
    }
    const next = [
      ...photos,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        url: trimmed,
        caption: '',
        name: 'Linked image',
        addedAt: new Date().toISOString(),
        isExternal: true,
      },
    ]
    onChange(next)
    setUrlInput('')
  }

  function handleCaptionChange(id, caption) {
    onChange(photos.map((p) => (p.id === id ? { ...p, caption } : p)))
  }

  function handleFramingChange(id, framing) {
    onChange(photos.map((p) => (p.id === id ? { ...p, framing } : p)))
  }

  function handleSetCover(id) {
    const target = photos.find((p) => p.id === id)
    if (!target) return
    onChange([target, ...photos.filter((p) => p.id !== id)])
  }

  function handleRemove(id) {
    onChange(photos.filter((p) => p.id !== id))
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-[#243b70]" />
          Notice Photos ({photos.length}/6)
        </Label>
        <span className="text-xs text-[#64748b]">
          Upload usage: {formatBytes(inlineBytes)} / {formatBytes(MAX_INLINE_BYTES)}
        </span>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          if (!disabled) processFiles(e.dataTransfer.files)
        }}
        className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
          dragging
            ? 'border-[#243b70] bg-slate-100'
            : 'border-slate-300 bg-slate-50 hover:border-slate-400'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          disabled={disabled || processing}
          onChange={(e) => {
            processFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <div className="mx-auto flex max-w-md flex-col items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-200/80 text-[#243b70]">
            <Upload className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-[#160f3a]">
            Drag and drop notice photos here, or browse from your device
          </p>
          <p className="text-xs text-[#64748b]">
            JPG, PNG, or WebP. Photos are automatically optimized for fast loading.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || processing}
            onClick={() => fileInputRef.current?.click()}
            className="mt-1"
          >
            <ImagePlus className="h-4 w-4" />
            {processing ? 'Optimizing photos...' : 'Choose Photos'}
          </Button>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
          <Input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste an image URL (https://...)"
            disabled={disabled}
            className="pl-9"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddUrl()
              }
            }}
          />
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={disabled || !urlInput.trim()}
          onClick={handleAddUrl}
        >
          Add URL
        </Button>
      </div>

      {error && <Alert variant="destructive">{error}</Alert>}

      {photos.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo, index) => {
            const framing = photo.framing || 'portrait'
            return (
              <div
                key={photo.id}
                className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white"
              >
                <div className="relative aspect-[4/3] w-full bg-slate-100">
                  <img
                    src={photo.url}
                    alt={photo.caption || photo.name || 'Notice attachment'}
                    loading="lazy"
                    decoding="async"
                    className={getPhotoImageClass(photo)}
                  />
                  {index === 0 && (
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-[#160f3a]/85 px-2 py-0.5 text-[11px] font-semibold text-white">
                      <Star className="h-3 w-3 fill-[#d6ad55] text-[#d6ad55]" />
                      Cover Photo
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-2.5">
                  <Input
                    type="text"
                    value={photo.caption || ''}
                    onChange={(e) => handleCaptionChange(photo.id, e.target.value)}
                    placeholder="Optional photo caption..."
                    disabled={disabled}
                    className="h-8 text-xs"
                  />
                  <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                    {[
                      { id: 'portrait', label: 'Face / Top' },
                      { id: 'center', label: 'Center' },
                      { id: 'full', label: 'Full Photo' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleFramingChange(photo.id, opt.id)}
                        className={`flex-1 rounded py-1 font-medium transition-colors cursor-pointer ${
                          framing === opt.id
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    {index > 0 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={disabled}
                        onClick={() => handleSetCover(photo.id)}
                        className="h-7 px-2 text-xs"
                      >
                        Set cover
                      </Button>
                    ) : (
                      <span className="text-[11px] font-medium text-slate-500">
                        Shown on card
                      </span>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={disabled}
                      onClick={() => handleRemove(photo.id)}
                      className="h-7 px-2 text-xs text-[#e11d48] hover:bg-[#ffe4ea] hover:text-[#9f1239]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function NoticePhotoPortal({
  notices = [],
  userEmail,
  autoSyncGmail = true,
  onSelectNoticeForView,
  onGoToCreateNotice,
}) {
  const [selectedNoticeId, setSelectedNoticeId] = useState(
    () => notices[0]?.id || ''
  )
  const [draftMap, setDraftMap] = useState({})
  const [saving, setSaving] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const activeId =
    notices.some((n) => n.id === selectedNoticeId)
      ? selectedNoticeId
      : notices[0]?.id || ''
  const selectedNotice = notices.find((n) => n.id === activeId) || null

  const currentPhotos = selectedNotice
    ? draftMap[selectedNotice.id] ?? selectedNotice.photos ?? []
    : []
  const hasUnsavedChanges =
    selectedNotice &&
    draftMap[selectedNotice.id] !== undefined

  function updateDraftPhotos(nextPhotos) {
    if (!selectedNotice) return
    setStatusMessage('')
    setErrorMessage('')
    setDraftMap((prev) => ({
      ...prev,
      [selectedNotice.id]: nextPhotos,
    }))
  }

  async function handleSavePhotos() {
    if (!selectedNotice) return
    setSaving(true)
    setStatusMessage('')
    setErrorMessage('')
    try {
      await updateDoc(doc(db, 'notices', selectedNotice.id), {
        photos: currentPhotos,
        coverImage: currentPhotos[0]?.url || '',
        connectedGmail: CONNECTED_GMAIL,
        updatedAt: serverTimestamp(),
        updatedBy: userEmail || CONNECTED_GMAIL,
      })

      setDraftMap((prev) => {
        const next = { ...prev }
        delete next[selectedNotice.id]
        return next
      })

      if (autoSyncGmail) {
        const sync = await notifyConnectedGmail({
          action: 'Notice Photos Updated',
          noticeTitle: selectedNotice.title,
          category: selectedNotice.category,
          summary: selectedNotice.shortDescription,
          photosCount: currentPhotos.length,
          actorEmail: userEmail,
        })
        setStatusMessage(
          sync.sent
            ? `Saved ${currentPhotos.length} photo(s) to "${selectedNotice.title}" and notified ${CONNECTED_GMAIL}.`
            : `Saved ${currentPhotos.length} photo(s) to "${selectedNotice.title}".`
        )
      } else {
        setStatusMessage(
          `Saved ${currentPhotos.length} photo(s) to "${selectedNotice.title}".`
        )
      }
    } catch {
      setErrorMessage(
        `Could not save photos. Verify that ${userEmail || CONNECTED_GMAIL} is allowed in your Firestore rules.`
      )
    }
    setSaving(false)
  }

  const allPhotos = notices.flatMap((notice) =>
    (notice.photos || []).map((photo, index) => ({
      ...photo,
      noticeId: notice.id,
      noticeTitle: notice.title,
      noticeCategory: notice.category,
      noticeDate: notice.createdAt,
      isCover: index === 0,
      notice,
    }))
  )

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="border-b border-slate-200 pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Camera className="h-5 w-5 text-[#243b70]" />
                Notice Photo Portal
              </CardTitle>
              <CardDescription className="mt-1">
                Attach, organize, and caption photos on any notice. Automatically linked with{' '}
                <span className="font-medium text-[#160f3a]">{CONNECTED_GMAIL}</span>.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              asChild
            >
              <a
                href={buildGmailComposeUrl({
                  subject: 'Notice or Photo Submission — Academia Digital Notice Board',
                  body: 'Hello Notice Desk,\n\nSubmission type:\nNotice title or photo description:\nDetails:\n\nI have attached the relevant notice or photograph.\n',
                })}
                target="_blank"
                rel="noreferrer"
              >
                <Mail className="h-4 w-4 text-[#243b70]" />
                Send Notice or Photo via Gmail
                <ExternalLink className="h-3.5 w-3.5 text-[#64748b]" />
              </a>
            </Button>
          </div>
          <p className="mt-2 text-xs text-slate-500">The Gmail composer opens with a prepared message. Attach your notice or photograph and send it from your email account.</p>
        </CardHeader>

        <CardContent className="pt-5 space-y-5">
          {notices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <p className="text-sm text-slate-500">
                No notices exist yet. Create your first notice to attach photos.
              </p>
              <Button
                type="button"
                className="mt-3"
                onClick={onGoToCreateNotice}
              >
                Create a Notice
              </Button>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <div className="space-y-2">
                  <Label htmlFor="portal-notice-select">
                    Select Notice to Manage Photos
                  </Label>
                  <select
                    id="portal-notice-select"
                    value={activeId}
                    onChange={(e) => {
                      setSelectedNoticeId(e.target.value)
                      setStatusMessage('')
                      setErrorMessage('')
                    }}
                    className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#243b70]/30 focus-visible:border-[#243b70]"
                  >
                    {notices.map((notice) => (
                      <option key={notice.id} value={notice.id}>
                        {notice.title} ({notice.category} · {(notice.photos || []).length} photo
                        {(notice.photos || []).length === 1 ? '' : 's'})
                      </option>
                    ))}
                  </select>
                </div>

                <Button
                  type="button"
                  onClick={handleSavePhotos}
                  disabled={saving || !hasUnsavedChanges}
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving photos...' : 'Save Notice Photos'}
                </Button>
              </div>

              {statusMessage && (
                <Alert variant="success">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{statusMessage}</span>
                </Alert>
              )}

              {errorMessage && (
                <Alert variant="destructive">
                  <span>{errorMessage}</span>
                </Alert>
              )}

              {selectedNotice && (
                <NoticePhotoUploader
                  photos={currentPhotos}
                  onChange={updateDraftPhotos}
                  disabled={saving}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-slate-200 pb-4">
          <CardTitle className="text-base">
            All Attached Notice Photos ({allPhotos.length})
          </CardTitle>
          <CardDescription>
            Preview every photo currently published across all college notices.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          {allPhotos.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No notice photos have been uploaded yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {allPhotos.map((item) => {
                const catStyle =
                  CATEGORY_STYLES[item.noticeCategory] || CATEGORY_STYLES.General
                return (
                  <div
                    key={`${item.noticeId}-${item.id}`}
                    className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectNoticeForView?.(item.notice)}
                      className="group relative aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left cursor-pointer"
                    >
                      <img
                        src={item.url}
                        alt={item.caption || item.noticeTitle}
                        loading="lazy"
                        decoding="async"
                        className={`${getPhotoImageClass(item)} transition-transform duration-500 ease-out group-hover:scale-[1.02]`}
                      />
                    </button>
                    <div className="flex flex-1 flex-col gap-1.5 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge className={catStyle.badge}>
                          {item.noticeCategory}
                        </Badge>
                        <span className="text-xs text-[#64748b]">
                          {formatDate(item.noticeDate)}
                        </span>
                      </div>
                      <p className="line-clamp-1 text-sm font-semibold text-[#160f3a]">
                        {item.noticeTitle}
                      </p>
                      {item.caption && (
                        <p className="line-clamp-1 text-xs text-[#64748b]">
                          {item.caption}
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
