/**
 * Reads Aileen's artwork file names, e.g. "1 Untitled 2026 Oil on paper 56x76cm.png":
 * hanging order, title, year, then the medium and (optionally) the size.
 * Sizes are either "<w>x<h>cm" or a paper size like "A3 paper".
 */

/** ISO paper sizes in cm, portrait. */
const PAPER_CM = {
	A1: [59.4, 84.1],
	A2: [42, 59.4],
	A3: [29.7, 42],
	A4: [21, 29.7],
	A5: [14.8, 21]
};

const NAME = /^(\d+)\s*(.+?)\s+((?:19|20)\d{2})\s+(.+?)\.(?:png|jpe?g|webp|tiff?)$/i;
const CM_SIZE = /\s*(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*cm$/i;
const PAPER_SIZE = /\s+(A[1-5])\s+paper$/i;

const tidy = (text) => text.replace(/\s+/g, ' ').trim().toLowerCase();
const number = (text) => Number(text.replace(',', '.'));
const slugify = (text) =>
	text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

/**
 * @param {string} fileName
 * @returns {null | { order: number, slug: string, title: string, year: number, medium: string,
 *   widthCm?: number, heightCm?: number, paper?: string }}
 */
export function parseArtworkName(fileName) {
	const match = NAME.exec(fileName.trim());
	if (!match) return null;
	const [, order, rawTitle, year, rest] = match;

	let medium = rest;
	let widthCm;
	let heightCm;
	let paper;

	const cm = CM_SIZE.exec(rest);
	const sheet = PAPER_SIZE.exec(rest);
	if (cm) {
		medium = rest.slice(0, cm.index);
		widthCm = number(cm[1]);
		heightCm = number(cm[2]);
	} else if (sheet) {
		paper = sheet[1].toUpperCase();
		[widthCm, heightCm] = PAPER_CM[paper];
		medium = `${rest.slice(0, sheet.index)} on paper`;
	}

	const title = tidy(rawTitle);
	return {
		order: Number(order),
		slug: `${Number(order)}-${slugify(title)}-${year}`,
		title,
		year: Number(year),
		medium: tidy(medium),
		widthCm,
		heightCm,
		paper
	};
}

/**
 * Artists write sizes either way round; trust the photo for which side is the long one.
 * @param {number} widthCm
 * @param {number} heightCm
 * @param {number} imageAspect width / height of the photo
 */
export function orientSize(widthCm, heightCm, imageAspect) {
	const photoLandscape = imageAspect > 1.02;
	const photoPortrait = imageAspect < 0.98;
	const swap = (photoLandscape && widthCm < heightCm) || (photoPortrait && widthCm > heightCm);
	return swap ? { widthCm: heightCm, heightCm: widthCm } : { widthCm, heightCm };
}
