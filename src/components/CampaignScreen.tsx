import { ArrowLeft, CheckCircle2, Play, Rocket } from 'lucide-react'
import { useState } from 'react'
import { CAMPAIGN_CHAPTERS } from '../data/campaign'
import { t } from '../data/i18n'
import type { CampaignChapter, CampaignStage } from '../data/types'
import { getActiveProfile, useGameStore } from '../store/useGameStore'
import { ModalDialog } from './ModalDialog'

export interface CampaignScreenProps {
  onBack: () => void
  onStartStage: (
    chapterIndex: number,
    stageIndex: number,
    chapter: CampaignChapter,
    stage: CampaignStage,
  ) => void
}

export function CampaignScreen({ onBack, onStartStage }: CampaignScreenProps) {
  const locale = useGameStore((s) => s.locale)
  const profiles = useGameStore((s) => s.profiles)
  const activeProfileId = useGameStore((s) => s.activeProfileId)
  const profile = getActiveProfile({ profiles, activeProfileId })

  const [briefing, setBriefing] = useState<{
    chapterIndex: number
    stageIndex: number
    chapter: CampaignChapter
    stage: CampaignStage
  } | null>(null)

  return (
    <div className="notebook-paper safe-area-shell min-h-dvh">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-2 py-4 sm:px-6 sm:py-6">
        <header className="neo-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} className="neo-btn px-3 text-sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t(locale, 'back')}</span>
            </button>
            <div>
              <h1 className="text-xl font-bold sm:text-2xl">{t(locale, 'campaignTitle')}</h1>
              <p className="text-xs font-medium text-[var(--muted)] sm:text-sm">
                {t(locale, 'campaignSubtitle')}
              </p>
            </div>
          </div>
        </header>

        <div className="space-y-4">
          {CAMPAIGN_CHAPTERS.map((chapter, chapterIdx) => {
            const chapterCleared = profile.campaignCompletedChapters.includes(chapter.id)
            return (
              <section key={chapter.id} className="neo-card bg-white p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="rounded-md border-2 border-[var(--ink)] px-2 py-0.5 font-mono text-xs font-extrabold text-white"
                        style={{ backgroundColor: chapter.accentColor }}
                      >
                        {t(locale, 'chapterLabel', { num: chapter.chapterNumber })}
                      </span>
                      {chapterCleared && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[var(--ink)] bg-[#dcfce7] px-2 py-0.5 font-mono text-xs font-bold">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#16a34a]" aria-hidden="true" />
                          {t(locale, 'chapterCompleted')}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1.5 text-lg font-bold">{chapter.title[locale]}</h2>
                    <p className="mt-0.5 text-sm font-medium text-[var(--muted)]">
                      {chapter.intro[locale]}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {chapter.stages.map((stage, stageIdx) => {
                    const done = profile.campaignCompletedStages.includes(stage.id)
                    return (
                      <div
                        key={stage.id}
                        className={`neo-card-sm flex flex-col justify-between gap-3 p-3.5 ${
                          done ? 'bg-[#dcfce7]/55' : 'bg-[var(--paper-card)]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-extrabold text-[var(--muted)]">
                              {t(locale, 'stageLabel', { num: stageIdx + 1 })}
                            </span>
                            {done && (
                              <span className="font-mono text-xs font-bold text-[#16a34a]">
                                ✓ {t(locale, 'stageCompleted')}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 text-base font-bold">{stage.title[locale]}</h3>
                          <p className="mt-1 text-xs font-medium text-[var(--muted)]">
                            {stage.missionBrief[locale]}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setBriefing({
                              chapterIndex: chapterIdx,
                              stageIndex: stageIdx,
                              chapter,
                              stage,
                            })
                          }
                          className="neo-btn bg-[#fef08a] px-3 py-1.5 text-xs"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t(locale, 'play')}</span>
                        </button>
                      </div>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      </div>

      <ModalDialog
        open={briefing !== null}
        onClose={() => setBriefing(null)}
        title={briefing ? briefing.stage.title[locale] : t(locale, 'missionBriefing')}
        closeLabel={t(locale, 'close')}
      >
        {briefing && (
          <div className="space-y-4">
            <div className="neo-card-sm bg-[#dbeafe] p-3.5">
              <p className="eyebrow">{t(locale, 'missionBriefing')}</p>
              <p className="text-sm font-bold text-[var(--ink)]">
                {briefing.chapter.intro[locale]}
              </p>
              <p className="mt-2 text-sm font-semibold text-[var(--muted)]">
                {briefing.stage.missionBrief[locale]}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBriefing(null)}
                className="neo-btn px-3 text-sm"
              >
                {t(locale, 'cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const current = briefing
                  setBriefing(null)
                  onStartStage(
                    current.chapterIndex,
                    current.stageIndex,
                    current.chapter,
                    current.stage,
                  )
                }}
                className="neo-btn bg-[#4ade80] px-4 text-sm"
              >
                <Rocket className="h-4 w-4" aria-hidden="true" />
                <span>{t(locale, 'launchStage')}</span>
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  )
}
