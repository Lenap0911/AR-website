import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: 'koqk0zco',
    dataset: 'production'
  },
  // https://aileen-roper.sanity.studio
  studioHost: 'aileen-roper',
  deployment: {
    appId: 'c4oz3j00eypxav6qyisk4xrr',
    /**
     * Enable auto-updates for studios.
     * Learn more at https://www.sanity.io/docs/studio/latest-version-of-sanity#k47faf43faf56
     */
    autoUpdates: true,
  },
})
