import {defineField, defineType} from 'sanity'

/** Single document: the intro text, contact details and portrait. */
export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Text & contact',
  type: 'document',
  fields: [
    defineField({
      name: 'introFirst',
      title: 'Intro, first paragraph',
      description: 'Shown next to the eye graphic when the page opens.',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'introSecond',
      title: 'Intro, second paragraph',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'email',
      title: 'Email',
      description: 'Shown under "say hi". Inquiries from the forms are sent to the address set on the server.',
      type: 'string',
      validation: (rule) => rule.required().email(),
    }),
    defineField({
      name: 'instagram',
      title: 'Instagram handle',
      description: 'Without the @, e.g. dextail_',
      type: 'string',
      validation: (rule) => rule.required().regex(/^[A-Za-z0-9._]+$/, {name: 'handle'}),
    }),
    defineField({
      name: 'portrait',
      title: 'Portrait',
      type: 'image',
      options: {hotspot: true},
    }),
  ],
  preview: {prepare: () => ({title: 'Text & contact'})},
})
