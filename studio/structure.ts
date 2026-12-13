import type {StructureResolver} from 'sanity/structure'

// Singletons open straight into their one document (id = type name); artworks are a normal list.
const singleton = (S: Parameters<StructureResolver>[0], type: string, title: string) =>
  S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(type))

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      S.documentTypeListItem('artwork').title('Artworks'),
      S.divider(),
      singleton(S, 'galleryOrder', 'Gallery order'),
      singleton(S, 'storyText', 'Story text'),
      singleton(S, 'siteSettings', 'Site settings'),
    ])
