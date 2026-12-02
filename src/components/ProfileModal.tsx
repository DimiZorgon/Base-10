import { Check, Plus, Trash2, User } from 'lucide-react'
import { useState } from 'react'
import { t } from '../data/i18n'
import { useGameStore } from '../store/useGameStore'
import { ModalDialog } from './ModalDialog'

export interface ProfileModalProps {
  open: boolean
  onClose: () => void
}

export function ProfileModal({ open, onClose }: ProfileModalProps) {
  const locale = useGameStore((s) => s.locale)
  const profiles = useGameStore((s) => s.profiles)
  const activeProfileId = useGameStore((s) => s.activeProfileId)
  const createProfile = useGameStore((s) => s.createProfile)
  const selectProfile = useGameStore((s) => s.selectProfile)
  const renameProfile = useGameStore((s) => s.renameProfile)
  const deleteProfile = useGameStore((s) => s.deleteProfile)

  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    createProfile(newName)
    setNewName('')
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={t(locale, 'profilesTitle')}
      closeLabel={t(locale, 'close')}
    >
      <div className="space-y-4">
        <form onSubmit={handleCreate} className="flex flex-col gap-2 sm:flex-row">
          <input
            id="new-profile-name"
            name="newProfileName"
            type="text"
            aria-label={t(locale, 'newProfilePlaceholder')}
            value={newName}
            maxLength={24}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t(locale, 'newProfilePlaceholder')}
            className="min-w-0 flex-1 rounded-lg border-2 border-[var(--ink)] bg-white px-3 py-2 text-sm font-semibold"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="neo-btn shrink-0 bg-[#4ade80] px-3 text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{t(locale, 'createProfile')}</span>
          </button>
        </form>

        <ul className="space-y-2.5">
          {profiles.map((profile) => {
            const isActive = profile.id === activeProfileId
            const isEditing = editingId === profile.id
            const totalStars = Object.values(profile.lessonStars).reduce((a, b) => a + b, 0)
            return (
              <li
                key={profile.id}
                className={`neo-card-sm flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between ${
                  isActive ? 'bg-[#dbeafe]' : 'bg-white'
                }`}
              >
                {isEditing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      renameProfile(profile.id, editValue)
                      setEditingId(null)
                    }}
                    className="flex w-full flex-col gap-2 sm:flex-row sm:items-center"
                  >
                    <input
                      id={`rename-profile-${profile.id}`}
                      name="renameProfileName"
                      type="text"
                      aria-label={t(locale, 'renameLabel')}
                      value={editValue}
                      maxLength={24}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="min-w-0 flex-1 rounded-lg border-2 border-[var(--ink)] bg-white px-3 py-2 text-sm font-bold"
                    />
                    <div className="flex shrink-0 items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="neo-btn px-3 text-xs"
                      >
                        {t(locale, 'cancel')}
                      </button>
                      <button
                        type="submit"
                        disabled={!editValue.trim()}
                        className="neo-btn bg-[#4ade80] px-3 text-xs"
                      >
                        {t(locale, 'save')}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[var(--ink)] text-white"
                        style={{ backgroundColor: profile.avatarColor }}
                      >
                        <User className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-bold text-[var(--ink)]">{profile.name}</div>
                        <div className="font-mono text-xs text-[var(--muted)]">
                          ★ {totalStars} · {profile.campaignCompletedStages.length}/15
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => selectProfile(profile.id)}
                          className="neo-btn bg-[#fef08a] px-2.5 text-xs"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t(locale, 'confirm')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(profile.id)
                          setEditValue(profile.name)
                        }}
                        className="neo-btn px-2.5 text-xs"
                      >
                        {t(locale, 'renameLabel')}
                      </button>
                      {profiles.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deleteProfile(profile.id)}
                          aria-label={t(locale, 'deleteLabel')}
                          className="neo-btn bg-[#fee2e2] px-2 text-xs"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </ModalDialog>
  )
}
