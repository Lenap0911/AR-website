import {defineField, defineType} from 'sanity'

// Mirrors Artwork in src/lib/content/types.ts (the site maps these fields in src/lib/content/sanity.ts).
export const artwork = defineType({
  name: 'artwork',
  title: 'Artwork',
  type: 'document',
  fields: [
    defineField({name: 'title', type: 'string', validation: (r) => r.required()}),
    defineField({
      name: 'slug',
      type: 'slug',
      description: 'The web address of the piece. Click "Generate" after typing the title.',
      options: {source: 'title', maxLength: 96},
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'image',
      type: 'image',
      options: {hotspot: true},
      validation: (r) => r.required(),
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt text',
          type: 'string',
          description: 'A short description for people who cannot see the image.',
        }),
      ],
    }),
    defineField({
      name: 'medium',
      type: 'string',
      description: 'e.g. oil on linen',
      validation: (r) => r.required(),
    }),
    defineField({name: 'size', type: 'string', description: 'e.g. 50 x 70 cm'}),
    defineField({
      name: 'year',
      type: 'number',
      validation: (r) => r.integer().min(1900).max(2100),
    }),
    defineField({
      name: 'status',
      type: 'string',
      initialValue: 'portfolio',
      options: {
        list: [
          {title: 'For sale', value: 'forSale'},
          {title: 'Sold', value: 'sold'},
          {title: 'Portfolio only', value: 'portfolio'},
        ],
        layout: 'radio',
      },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'priceEur',
      title: 'Price (€)',
      type: 'number',
      description: 'Whole euros. Needed when the piece is for sale.',
      hidden: ({parent}) => parent?.status !== 'forSale',
      validation: (r) =>
        r.integer().min(0).custom((price, ctx) => {
          const status = (ctx.parent as {status?: string} | undefined)?.status
          return status === 'forSale' && price == null ? 'Add a price for a piece that is for sale' : true
        }),
    }),
    defineField({
      name: 'showInGallery',
      title: 'Show in the 3D gallery',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {
    select: {title: 'title', year: 'year', status: 'status', media: 'image'},
    prepare: ({title, year, status, media}) => ({
      title,
      subtitle: [year, status === 'forSale' ? 'for sale' : status].filter(Boolean).join(' · '),
      media,
    }),
  },
})
