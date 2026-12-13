import {defineArrayMember, defineField, defineType} from 'sanity'

// One-of-a-kind documents. Each is opened directly from the Studio menu (see structure.ts)
// under a fixed id, so there is never more than one of each.

export const galleryOrder = defineType({
  name: 'galleryOrder',
  title: 'Gallery order',
  type: 'document',
  fields: [
    defineField({
      name: 'artworks',
      title: 'Hanging order (left to right)',
      description:
        'Drag to reorder. Pieces marked "show in the 3D gallery" but missing here are hung at the end.',
      type: 'array',
      of: [defineArrayMember({type: 'reference', to: [{type: 'artwork'}]})],
      validation: (r) => r.unique(),
    }),
  ],
  preview: {prepare: () => ({title: 'Gallery order'})},
})

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  fields: [
    defineField({name: 'email', type: 'string', validation: (r) => r.required().email()}),
    defineField({
      name: 'instagram',
      type: 'string',
      description: 'Your Instagram username, without the @',
      validation: (r) => r.required().regex(/^[A-Za-z0-9._]+$/, {name: 'username'}),
    }),
    defineField({name: 'portrait', type: 'image', options: {hotspot: true}}),
  ],
  preview: {prepare: () => ({title: 'Site settings'})},
})

export const storyText = defineType({
  name: 'storyText',
  title: 'Story text',
  type: 'document',
  fields: [
    defineField({
      name: 'introFirst',
      title: 'Intro, first part',
      type: 'text',
      rows: 3,
      validation: (r) => r.required().max(300),
    }),
    defineField({
      name: 'introSecond',
      title: 'Intro, second part',
      type: 'text',
      rows: 4,
      validation: (r) => r.required().max(400),
    }),
  ],
  preview: {prepare: () => ({title: 'Story text'})},
})
