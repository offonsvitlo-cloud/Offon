'use client'

import { useEffect, useState } from 'react'
import { Check, LoaderCircle, TriangleAlert, Wand2, X } from 'lucide-react'
import { getTelegram, haptic, type Address } from '@/lib/api'
import { DTEK_SITE, snapshotQueues } from '@/lib/queues'
import { queueLabel } from '@/lib/i18n'
import type { Snapshot } from '@/lib/schedule'
import { cn } from '@/lib/utils'
import { useActions, useT } from '@/hooks/use-app-data'

function openDtek() {
  const tg = getTelegram()
  try {
    if (tg?.openLink) {
      tg.openLink(DTEK_SITE)
      return
    }
  } catch {}
  window.open(DTEK_SITE, '_blank', 'noopener')
}

/** Карточка вместо графика: у адреса указана очередь, которой больше нет в данных ДТЕК. */
export function QueueChangedCard({ address, snapshot, onChange }: { address: Address; snapshot: Snapshot; onChange: () => void }) {
  const { t, lang } = useT()
  const n = snapshotQueues(snapshot).length
  return (
    <section className="space-y-3 rounded-3xl border border-warn/50 bg-warn/10 p-4" aria-label={t('qchg.title')}>
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-warn/20 text-warn-foreground dark:text-warn">
          <TriangleAlert className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-lg font-bold">{t('qchg.title')}</p>
          <p className="text-sm text-muted-foreground">
            {t('qchg.desc', { label: address.label, q: queueLabel(lang, address.queue).replace(/^\S+\s/, ''), n })}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          haptic('light')
          onChange()
        }}
        className="w-full rounded-full bg-warn py-2.5 font-medium text-warn-foreground"
      >
        {t('qchg.pick')}
      </button>
      <button type="button" onClick={openDtek} className="w-full rounded-full border py-2 text-sm font-medium hover:bg-muted">
        {t('qchg.site')}
      </button>
    </section>
  )
}

export function ChangeQueueSheet({ address, snapshot, onClose }: { address: Address; snapshot: Snapshot; onClose: () => void }) {
  const { t, lang } = useT()
  const { updateAddress, detectQueue } = useActions()
  const queues = snapshotQueues(snapshot)
  const [pick, setPick] = useState<string>(queues.includes(address.queue) ? address.queue : '')
  const [busy, setBusy] = useState(false)
  const [detecting, setDetecting] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const detect = async () => {
    setDetecting(true)
    setMsg(null)
    try {
      const r = await detectQueue(address.id)
      if (r.updated && r.queue) {
        haptic('medium')
        setMsg(t('qchg.detected', { q: queueLabel(lang, r.queue) }))
        setTimeout(onClose, 900)
      } else {
        setMsg(t('qchg.detectFail'))
      }
    } catch {
      setMsg(t('qchg.detectFail'))
    } finally {
      setDetecting(false)
    }
  }

  const save = async () => {
    if (!pick) return
    setBusy(true)
    setMsg(null)
    try {
      await updateAddress(address.id, { queue: pick, queueDisplay: snapshot.groupNames?.[pick] ?? pick })
      haptic('medium')
      onClose()
    } catch {
      setMsg(t('err.generic'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="presentation">
      <button type="button" aria-label={t('sheet.close')} onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        role="dialog"
        aria-modal="true"
        className="relative max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border-t bg-card p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-2xl"
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-muted" aria-hidden="true" />
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">{t('qchg.pick')}</h2>
          <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-muted" aria-label={t('sheet.close')}>
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {address.label} · {queueLabel(lang, address.queue)}
        </p>

        <button
          type="button"
          onClick={detect}
          disabled={detecting}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-on/50 py-2.5 text-sm font-medium text-on hover:bg-on-soft disabled:opacity-60"
        >
          {detecting ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <Wand2 className="size-4" aria-hidden="true" />}
          {t('qchg.detect')}
        </button>

        <fieldset className="mt-4">
          <legend className="mb-1.5 text-sm font-medium">{t('sheet.queue')}</legend>
          <div className="grid grid-cols-4 gap-2">
            {queues.map((q) => (
              <button
                key={q}
                type="button"
                aria-pressed={pick === q}
                onClick={() => setPick(q)}
                className={cn(
                  'flex h-11 items-center justify-center gap-1 rounded-xl border text-sm font-medium tabular-nums transition-colors',
                  pick === q ? 'border-on bg-on text-on-foreground' : 'bg-card hover:bg-muted',
                )}
              >
                {pick === q && <Check className="size-4" aria-hidden="true" />}
                {q.replace(/^GPV/, '')}
              </button>
            ))}
          </div>
        </fieldset>

        {msg && (
          <p role="status" className="mt-3 text-center text-sm text-muted-foreground">
            {msg}
          </p>
        )}
        <button
          type="button"
          onClick={save}
          disabled={!pick || busy}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-on text-lg font-medium text-on-foreground disabled:opacity-50"
        >
          {busy && <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />}
          {t('qchg.save')}
        </button>
        <button type="button" onClick={openDtek} className="mt-2 w-full rounded-full border py-2 text-sm font-medium hover:bg-muted">
          {t('qchg.site')}
        </button>
      </div>
    </div>
  )
}
