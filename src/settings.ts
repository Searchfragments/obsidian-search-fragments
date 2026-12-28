import { App, PluginSettingTab, Setting, type SettingDefinitionItem } from 'obsidian'
import { DEFAULT_ENDPOINT, DEFAULT_MAX_NOTES, NETWORK_DISCLOSURE } from './constants'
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

  getSettingDefinitions(): SettingDefinitionItem[] {
    return [
      {
        name: 'Privacy',
        desc: NETWORK_DISCLOSURE,
      },
      {
        name: 'API key',
        desc: 'Optional. Sent as Authorization Bearer when set. Leave empty to use the free daily limit.',
        render: (setting: Setting) => {
          setting.addText((text) => {
            text.inputEl.type = 'password'
            text
              .setPlaceholder('Optional')
              .setValue(this.plugin.settings.apiKey)
              .onChange(async (value) => {
                this.plugin.settings.apiKey = value.trim()
                await this.plugin.saveSettings()
              })
          })
        },
      },
      {
        name: 'Endpoint URL',
        desc: 'Search Fragments MCP endpoint.',
        control: {
          type: 'text',
          key: 'endpoint',
          placeholder: DEFAULT_ENDPOINT,
          defaultValue: DEFAULT_ENDPOINT,
        },
      },
      {
        name: 'Max notes per batch',
        desc: 'Maximum Markdown notes checked by Check changed notes.',
        control: {
          type: 'number',
          key: 'maxNotes',
          min: 1,
          step: 1,
          placeholder: String(DEFAULT_MAX_NOTES),
          defaultValue: DEFAULT_MAX_NOTES,
        },
      },
    ]
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    if (key === 'apiKey') {
      this.plugin.settings.apiKey = typeof value === 'string' ? value.trim() : ''
    } else if (key === 'endpoint') {
      const next = typeof value === 'string' ? value.trim() : ''
      this.plugin.settings.endpoint = next || DEFAULT_ENDPOINT
    } else if (key === 'maxNotes') {
      this.plugin.settings.maxNotes = clampMaxNotes(value)
    } else if (key === 'lastCheckAt' && typeof value === 'number' && Number.isFinite(value)) {
      this.plugin.settings.lastCheckAt = value
    }
    await this.plugin.saveSettings()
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
