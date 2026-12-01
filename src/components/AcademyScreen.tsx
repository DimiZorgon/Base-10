import { ArrowLeft, Play, Star } from 'lucide-react'
import { useState } from 'react'
import { categoryLabel, t } from '../data/i18n'
import { LESSON_CATEGORIES, LESSONS } from '../data/lessons'
import type { LessonCategory, LessonDef } from '../data/types'
import { getActiveProfile, useGameStore } from '../store/useGameStore'

export interface AcademyScreenProps {
  onBack: () => void
  onStartLesson: (lesson: LessonDef) => void
}

export function AcademyScreen({ onBack, onStartLesson }: AcademyScreenProps) {
  const locale = useGameStore((s) => s.locale)
  const profiles = useGameStore((s) => s.profiles)
  const activeProfileId = useGameStore((s) => s.activeProfileId)
  const profile = getActiveProfile({ profiles, activeProfileId })

  const [selectedCategory, setSelectedCategory] = useState<LessonCategory | 'all'>('all')

  const filtered =
    selectedCategory === 'all'
      ? LESSONS
      : LESSONS.filter((lesson) => lesson.category === selectedCategory)

  const totalStars = Object.values(profile.lessonStars).reduce((a, b) => a + b, 0)

  return (
    <div className="notebook-paper safe-area-shell min-h-dvh">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-2 py-4 sm:px-6 sm:py-6">
        <header className="neo-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} className="neo-btn px-3 text-sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t(locale, 'back')}</span>
            </button>
            <div>
              <h1 className="text-xl font-bold sm:text-2xl">{t(locale, 'academyTitle')}</h1>
              <p className="text-xs font-medium text-[var(--muted)] sm:text-sm">
                {t(locale, 'academySubtitle')}
              </p>
            </div>
          </div>

          <div className="neo-card-sm flex items-center gap-1.5 bg-[#fef9c3] px-3 py-1.5 font-mono text-xs font-extrabold">
            <Star className="h-4 w-4 fill-[#facc15] text-[var(--ink)]" aria-hidden="true" />
            <span>
              {t(locale, 'starsProgress', { earned: totalStars, total: LESSONS.length * 3 })}
            </span>
          </div>
        </header>

        {/* Category Filter */}
        <nav aria-label="Categories" className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`neo-btn px-3 text-xs sm:text-sm ${
              selectedCategory === 'all' ? 'bg-[#facc15]' : 'bg-white'
            }`}
          >
            {t(locale, 'allDifficulties')} ({LESSONS.length})
          </button>
          {LESSON_CATEGORIES.map((cat) => {
            const count = LESSONS.filter((l) => l.category === cat.id).length
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className="neo-btn px-3 text-xs sm:text-sm"
                style={{
                  backgroundColor: selectedCategory === cat.id ? cat.accentBg : '#ffffff',
                }}
              >
                {categoryLabel(locale, cat.id)} ({count})
              </button>
            )
          })}
        </nav>

        {/* Lesson Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((lesson) => {
            const stars = profile.lessonStars[lesson.id] ?? 0
            const catMeta = LESSON_CATEGORIES.find((c) => c.id === lesson.category)
            return (
              <article
                key={lesson.id}
                className="neo-card flex flex-col justify-between gap-3 bg-white p-4"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span
                      className="rounded-md border border-[var(--ink)] px-2 py-0.5 font-mono text-[11px] font-extrabold"
                      style={{ backgroundColor: catMeta?.accentBg ?? '#f3ede0' }}
                    >
                      #{lesson.index} · {categoryLabel(locale, lesson.category)}
                    </span>
                    <div className="flex items-center gap-0.5" aria-label={`${stars}/3`}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`h-4 w-4 ${
                            n <= stars
                              ? 'fill-[#facc15] text-[var(--ink)]'
                              : 'fill-transparent text-[var(--line)]'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  </div>
                  <h2 className="text-base font-bold">{lesson.title[locale]}</h2>
                  <p className="mt-1 text-xs font-medium text-[var(--muted)]">
                    {lesson.description[locale]}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] pt-2.5">
                  <span className="font-mono text-xs font-bold text-[var(--muted)]">
                    {lesson.options.totalQuestions
                      ? t(locale, 'questionsCount', { count: lesson.options.totalQuestions })
                      : t(locale, 'infiniteQuestions')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartLesson(lesson)}
                    className="neo-btn bg-[#4ade80] px-3 py-1 text-xs"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t(locale, 'play')}</span>
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </div>
  )
}
