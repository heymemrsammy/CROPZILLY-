import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STUDENT_HUB_CATEGORIES,
  STUDENT_HUB_COUNTRIES,
  STUDENT_HUB_FAQS,
  STUDENT_HUB_SEARCH_INDEX,
  STUDENT_HUB_SEO,
  buildStudentHubFaqSchemaJson,
  filterCountriesByHubQuery,
  levenshteinDistance,
  searchStudentHub
} from './studentHubData.ts';

const FORBIDDEN_WORDS = ['official', 'accepted', 'guaranteed', 'compliant', 'approved'];

test('Student Hub includes all 6 required countries with local SVG flag codes', () => {
  assert.equal(STUDENT_HUB_COUNTRIES.length, 6);
  const bySlug = new Map(STUDENT_HUB_COUNTRIES.map((c) => [c.slug, c]));

  assert.equal(bySlug.get('usa')?.isoCode, 'us');
  assert.equal(bySlug.get('uk')?.isoCode, 'gb');
  assert.equal(bySlug.get('saudi-arabia')?.isoCode, 'sa');
  assert.equal(bySlug.get('india')?.isoCode, 'in');
  assert.equal(bySlug.get('pakistan')?.isoCode, 'pk');
  assert.equal(bySlug.get('uae')?.isoCode, 'ae');

  // Saudi Arabia flag lettering must stay undistorted
  assert.equal(bySlug.get('saudi-arabia')?.preserveTextRatio, true);
  assert.equal(bySlug.get('usa')?.existingPath, '/student-hub/usa');
  assert.equal(bySlug.get('uk')?.existingPath, '/student-hub/uk');
  assert.equal(bySlug.get('saudi-arabia')?.existingPath, '/student-hub/saudi-arabia');
  assert.equal(bySlug.get('india')?.existingPath, '/student-hub/india');
  assert.equal(bySlug.get('pakistan')?.existingPath, '/student-hub/pakistan');
  assert.equal(bySlug.get('uae')?.existingPath, '/student-hub/uae');
  for (const country of STUDENT_HUB_COUNTRIES) {
    assert.equal(country.toolCount, 7);
  }
});

test('Typo-tolerant search finds countries, exams, visas, and passports', () => {
  assert.equal(levenshteinDistance('pakstan', 'pakistan'), 1);

  const pkResults = searchStudentHub('pakstan');
  assert.ok(pkResults.length > 0, 'expected matches for "pakstan"');
  assert.equal(pkResults[0].entry.countrySlug, 'pakistan');
  assert.equal(pkResults[0].matchedFuzzy, true);

  const passportResults = searchStudentHub('pasport');
  assert.ok(passportResults.some((r) => r.entry.categories.includes('Passport')));

  const ibpsResults = searchStudentHub('ibsp');
  assert.ok(ibpsResults.some((r) => r.entry.id === 'in-ibps'));

  const emiratesResults = searchStudentHub('emirats');
  assert.ok(emiratesResults.some((r) => r.entry.countrySlug === 'uae'));

  const dsResults = searchStudentHub('ds160');
  assert.ok(dsResults.some((r) => r.entry.id === 'us-ds160'));
});

test('Category filters narrow search entries and country cards accurately', () => {
  assert.deepEqual(STUDENT_HUB_CATEGORIES, ['Jobs', 'Admissions', 'Visa', 'Passport', 'ID Card']);

  const jobsOnly = searchStudentHub('', ['Jobs'], 40);
  assert.ok(jobsOnly.length > 0);
  assert.ok(jobsOnly.every((r) => r.entry.categories.includes('Jobs')));

  const visaCountries = filterCountriesByHubQuery('', ['Visa']);
  assert.ok(visaCountries.some((c) => c.slug === 'usa'));
  assert.ok(visaCountries.some((c) => c.slug === 'uk'));
  assert.ok(visaCountries.some((c) => c.slug === 'saudi-arabia'));
  assert.ok(visaCountries.some((c) => c.slug === 'uae'));
});

test('Student Hub copy avoids forbidden words and provides valid FAQPage schema', () => {
  assert.equal(STUDENT_HUB_SEO.path, '/student-hub');
  assert.equal(STUDENT_HUB_SEO.h1, 'Photo and document tools for students worldwide');
  assert.equal(STUDENT_HUB_FAQS.length, 6);

  const allCopy = [
    STUDENT_HUB_SEO.title,
    STUDENT_HUB_SEO.description,
    STUDENT_HUB_SEO.h1,
    ...STUDENT_HUB_COUNTRIES.flatMap((c) => [c.name, c.summary]),
    ...STUDENT_HUB_SEARCH_INDEX.flatMap((e) => [e.title, e.subtitle]),
    ...STUDENT_HUB_FAQS.flatMap((f) => [f.question, f.answer])
  ]
    .join(' ')
    .toLowerCase();

  for (const word of FORBIDDEN_WORDS) {
    assert.ok(
      !new RegExp(`\\b${word}\\b`, 'i').test(allCopy),
      `Forbidden word "${word}" appeared in Student Hub copy`
    );
  }

  const schema = JSON.parse(buildStudentHubFaqSchemaJson());
  assert.equal(schema['@type'], 'FAQPage');
  assert.equal(schema.mainEntity.length, 6);
  for (const item of schema.mainEntity) {
    assert.equal(item['@type'], 'Question');
    assert.ok(item.name.length > 5);
    assert.ok(item.acceptedAnswer.text.length > 10);
  }
});
