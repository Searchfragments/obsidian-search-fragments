import {
  MarkdownView,
  Notice,
  Plugin,
  TFile,
  requestUrl,
} from 'obsidian'
import { clampMaxNotes, isOversize, selectChangedMarkdownNotes } from './check'
import {
  DEFAULT_ENDPOINT,
  LIMIT_NOTICE,
  OVERSIZE_NOTICE,
} from './constants'
import { formatVerdictBlock, stripVerdictBlock, upsertVerdictBlock } from './format'
import { headerValue, type HttpTransport } from './http'
import { LimitError, createMcpClient } from './mcp'
import { asNumber, asString, errorMessage, isRecord } from './parse'
import {
  DEFAULT_SETTINGS,
  SearchFragmentsSettingTab,
  type SearchFragmentsSettings,
} from './settings'
import { tally } from './verdict'

export default class SearchFragmentsPlugin extends Plugin {
  settings: SearchFragmentsSettings = { ...DEFAULT_SETTINGS }
  private running = false

  async onload() {
    await this.loadSettings()

    this.addCommand({
      id: 'check-this-note',
      name: 'Check this note',
      checkCallback: (checking: boolean) => {
        const view = this.app.workspace.getActiveViewOfType(MarkdownView)
        if (!view?.file) return false
        if (!checking) void this.checkThisNote(view)
        return true
      },
    })

    this.addCommand({
      id: 'check-changed-notes',
      name: 'Check changed notes',
      callback: () => {
        void this.checkChangedNotes()
      },
    })

    this.addSettingTab(new SearchFragmentsSettingTab(this.app, this))
  }

  onunload() {
    this.running = false
  }

  async loadSettings() {
    const loaded: unknown = await this.loadData()
    const data = isRecord(loaded) ? loaded : {}
    this.settings = {
      apiKey: asString(data.apiKey) ?? DEFAULT_SETTINGS.apiKey,
      endpoint: asString(data.endpoint) || DEFAULT_ENDPOINT,
      maxNotes: clampMaxNotes(data.maxNotes ?? DEFAULT_SETTINGS.maxNotes),
      lastCheckAt: asNumber(data.lastCheckAt) ?? DEFAULT_SETTINGS.lastCheckAt,
    }
  }

  async saveSettings() {
    await this.saveData(this.settings)
  }

  private transport(): HttpTransport {
    return async (url, init) => {
      const res = await requestUrl({
        url,
        method: init.method,
        headers: init.headers,
        body: init.body,
        contentType: 'application/json',
        throw: false,
      })
      return {
        status: res.status,
        headers: {
          get(name: string) {
            return headerValue(res.headers, name)
          },
        },
        text() {
          return Promise.resolve(res.text)
        },
      }
    }
  }

  private client() {
    return createMcpClient({
      transport: this.transport(),
      endpoint: this.settings.endpoint || DEFAULT_ENDPOINT,
      apiKey: this.settings.apiKey,
    })
  }

  private async checkThisNote(view: MarkdownView) {
    if (this.running) {
      new Notice('Search Fragments is already checking notes.')
      return
    }
    const file = view.file
    if (!file) {
      new Notice('Open a Markdown note to check it.')
      return
    }
    this.running = true
    try {
      const original = view.editor.getValue()
      if (isOversize(original)) {
        new Notice(`${file.path}: ${OVERSIZE_NOTICE}`)
        return
      }
      new Notice(`Checking ${file.basename} with Search Fragments.`)
      const points = await this.client().scanDocument(stripVerdictBlock(original))
      const date = new Date().toISOString().slice(0, 10)
      const block = formatVerdictBlock({ filePath: file.path, date, points })
      const updated = upsertVerdictBlock(original, block)
      if (view.file?.path === file.path) {
        view.editor.setValue(updated)
      } else {
        await this.app.vault.process(file, () => updated)
      }
      const counts = tally(points)
      new Notice(
        `${file.basename}: Found ${counts.Found} · Leads ${counts.Leads} · Contradicted ${counts.Contradicted} · Not reachable ${counts['Not reachable']}`,
      )
    } catch (err) {
      this.handleCheckError(err)
    } finally {
      this.running = false
    }
  }

  private async checkChangedNotes() {
    if (this.running) {
      new Notice('Search Fragments is already checking notes.')
      return
    }
    this.running = true
    const startedAt = Date.now()
    try {
      const files = this.app.vault.getMarkdownFiles().map((file) => ({
        path: file.path,
        extension: file.extension,
        mtime: file.stat.mtime,
        file,
      }))
      const selected = selectChangedMarkdownNotes(files, this.settings.lastCheckAt, this.settings.maxNotes)
      if (!selected.length) {
        new Notice('No Markdown notes changed since the last check.')
        this.settings.lastCheckAt = startedAt
        await this.saveSettings()
        return
      }

      new Notice(`Checking ${selected.length} changed note(s) with Search Fragments.`)
      const client = this.client()
      await client.initialize()
      let checked = 0

      for (const item of selected) {
        const file = this.app.vault.getAbstractFileByPath(item.path)
        if (!(file instanceof TFile)) continue
        const original = await this.app.vault.read(file)
        if (isOversize(original)) {
          new Notice(`${file.path}: ${OVERSIZE_NOTICE}`)
          continue
        }
        const points = await client.scanDocument(stripVerdictBlock(original))
        const date = new Date().toISOString().slice(0, 10)
        const block = formatVerdictBlock({ filePath: file.path, date, points })
        await this.writeNote(file, original, block)
        checked += 1
      }

      this.settings.lastCheckAt = startedAt
      await this.saveSettings()
      new Notice(`Search Fragments checked ${checked} note(s).`)
    } catch (err) {
      this.handleCheckError(err)
    } finally {
      this.running = false
    }
  }

  private async writeNote(file: TFile, original: string, block: string) {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView)
    if (view?.file?.path === file.path) {
      const current = view.editor.getValue()
      view.editor.setValue(upsertVerdictBlock(current, block))
      return
    }
    await this.app.vault.process(file, (data) => upsertVerdictBlock(data || original, block))
  }

  private handleCheckError(err: unknown) {
    if (err instanceof LimitError) {
      new Notice(LIMIT_NOTICE)
      return
    }
    const message = errorMessage(err)
    new Notice(message || 'Search Fragments could not finish the check.')
  }
}
