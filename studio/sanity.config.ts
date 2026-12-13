import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes, SINGLETON_TYPES} from './schemaTypes'
import {structure} from './structure'

const singletons = new Set<string>(SINGLETON_TYPES)

export default defineConfig({
  name: 'default',
  title: 'Aileen Roper',

  projectId: 'koqk0zco',
  dataset: 'production',

  plugins: [structureTool({structure}), visionTool()],

  schema: {
    types: schemaTypes,
    // singletons can't be created from the "new document" menu
    templates: (templates) => templates.filter(({schemaType}) => !singletons.has(schemaType)),
  },

  document: {
    // nor duplicated or deleted
    actions: (actions, {schemaType}) =>
      singletons.has(schemaType)
        ? actions.filter(({action}) => action && ['publish', 'discardChanges', 'restore'].includes(action))
        : actions,
  },
})
