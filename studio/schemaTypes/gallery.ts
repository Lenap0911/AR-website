import {defineArrayMember, defineField, defineType} from 'sanity'

/** Single document: which pieces hang in the 3D gallery on the home page, left to right. */
export const gallery = defineType({
  name: 'gallery',
  title: '3D gallery',
  type: 'document',
  fields: [
    defineField({
      name: 'pieces',
      title: 'Pieces, in hanging order',
      description: 'Drag to reorder. The first piece hangs on the left.',
      type: 'array',
      of: [defineArrayMember({type: 'reference', to: [{type: 'artwork'}]})],
      validation: (rule) => rule.unique(),
    }),
  ],
  preview: {prepare: () => ({title: '3D gallery'})},
})
