import { App, PluginSettingTab, Setting } from 'obsidian'
import { DEFAULT_ENDPOINT, DEFAULT_MAX_NOTES } from './constants'
import { clampMaxNotes } from './check'
import type SearchFragmentsPlugin from './main'

export interface SearchFragmentsSettings {
  apiKey: string
  endpoint: string
  maxNotes: number
  lastCheckAt: number
}

export const DEFAULT_SETTINGS: SearchFragmentsSettings = {
  apiKey: '',
  endpoint: DEFAULT_ENDPOINT,
  maxNotes: DEFAULT_MAX_NOTES,
  lastCheckAt: 0,
}

export class SearchFragmentsSettingTab extends PluginSettingTab {
  plugin: SearchFragmentsPlugin

  constructor(app: App, plugin: SearchFragmentsPlugin) {
    super(app, plugin)
    this.plugin = plugin
  }

  display(): void {
    const { containerEl } = this
    containerEl.empty()

    const note = containerEl.createDiv({ cls: 'search-fragments-settings-note' })
    note.setText('Note text is sent to `searchfragments.com` for checking; document text is not stored in the logs.')

    new Setting(containerEl)
      .setName('API key')
      .setDesc('Optional. Sent as Authorization Bearer when set. Leave empty to use the free daily limit.')
      .addText((text) => {
        text.inputEl.type = 'password'
        text
          .setPlaceholder('Optional')
          .setValue(this.plugin.settings.apiKey)
          .onChange(async (value) => {
            this.plugin.settings.apiKey = value.trim()
            await this.plugin.saveSettings()
          })
      })

    new Setting(containerEl)
      .setName('Endpoint URL')
      .setDesc('Search Fragments MCP endpoint.')
      .addText((text) =>
        text
          .setPlaceholder(DEFAULT_ENDPOINT)
          .setValue(this.plugin.settings.endpoint)
          .onChange(async (value) => {
            this.plugin.settings.endpoint = value.trim() || DEFAULT_ENDPOINT
            await this.plugin.saveSettings()
          }),
      )

    new Setting(containerEl)
      .setName('Max notes per batch')
      .setDesc('Maximum Markdown notes checked by Check changed notes.')
      .addText((text) =>
        text
          .setPlaceholder(String(DEFAULT_MAX_NOTES))
          .setValue(String(this.plugin.settings.maxNotes))
          .onChange(async (value) => {
            this.plugin.settings.maxNotes = clampMaxNotes(value)
            await this.plugin.saveSettings()
          }),
      )
  }
}
