'use client'

import { useState } from 'react'
import { Upload } from 'lucide-react'
import { Button, Textarea, toast } from '@/components/ui'
import { api, errorMessage } from '@/lib/api/client'

type ImportResult = { dryRun: boolean; imported: number; results: { row: number; name: string; status: string }[] }

export function ContactImportForm() {
  const [csv, setCsv] = useState('name,phone,email\n')
  const [result, setResult] = useState<ImportResult | null>(null)
  const [busy, setBusy] = useState<'dry' | 'commit' | null>(null)

  async function run(dryRun: boolean) {
    setBusy(dryRun ? 'dry' : 'commit')
    try {
      const res = await api.post<ImportResult>('/api/contacts/import', { csv, dryRun })
      setResult(res.data)
      toast(dryRun ? 'Dry run complete' : `${res.data.imported} contacts imported`, 'success')
    } catch (error) {
      toast(errorMessage(error), 'error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-3">
      <label htmlFor="csv" className="block text-[12.5px] font-medium text-[var(--text-secondary)]">
        CSV contents
      </label>
      <Textarea
        id="csv"
        rows={8}
        value={csv}
        onChange={(e) => setCsv(e.target.value)}
        className="font-mono text-[12.5px]"
        spellCheck={false}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => run(true)} disabled={busy !== null}>
          {busy === 'dry' ? 'Checking…' : 'Dry run'}
        </Button>
        <Button onClick={() => run(false)} disabled={busy !== null || !result?.dryRun}>
          <Upload className="h-4 w-4" aria-hidden /> {busy === 'commit' ? 'Importing…' : 'Import now'}
        </Button>
      </div>
      {result ? (
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
          <p className="border-b border-[var(--divider)] px-4 py-2 text-[12.5px] font-medium">
            {result.dryRun ? 'Dry run — nothing saved yet' : `Imported ${result.imported} contacts`}
          </p>
          <ul className="max-h-64 divide-y divide-[var(--divider)] overflow-y-auto">
            {result.results.map((row) => (
              <li key={row.row} className="flex justify-between gap-3 px-4 py-2 text-[12.5px]">
                <span>
                  Row {row.row} · {row.name || 'unnamed'}
                </span>
                <span className="text-[var(--text-secondary)]">{row.status}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
