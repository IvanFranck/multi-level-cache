import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '../src/generated/prisma/client.js';

const TOTAL_EVENTS = 10_000;
const BATCH_SIZE = 1_000;
// Date fixe : les données restent identiques d'une exécution à l'autre.
const BASE_DATE = Date.UTC(2027, 0, 1);
const DAY_MS = 86_400_000;

const CATEGORIES = ['Concert', 'Festival', 'Conférence', 'Atelier', 'Exposition', 'Salon'];
const THEMES = ['Jazz', 'Tech', 'Cinéma', 'Gastronomie', 'Design', 'Littérature', 'Sport'];
const CITIES = [
  'Paris',
  'Lyon',
  'Marseille',
  'Bruxelles',
  'Genève',
  'Montréal',
  'Abidjan',
  'Dakar',
];

/** Slug unique : sert de clé pour ne pas réinsérer un événement déjà présent. */
function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function buildEvent(index: number): Prisma.EventCreateManyInput {
  const category = CATEGORIES[index % CATEGORIES.length];
  const theme = THEMES[index % THEMES.length];
  const city = CITIES[index % CITIES.length];

  const title = `${category} ${theme} #${index + 1}`;

  return {
    title,
    slug: slugify(title),
    location: city,
    date: new Date(BASE_DATE + (index % 730) * DAY_MS),
    description: `${category} sur le thème ${theme.toLowerCase()} à ${city}.`,
  };
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  let inserted = 0;

  for (let start = 0; start < TOTAL_EVENTS; start += BATCH_SIZE) {
    const size = Math.min(BATCH_SIZE, TOTAL_EVENTS - start);
    const data = Array.from({ length: size }, (_, offset) => buildEvent(start + offset));
    const { count } = await prisma.event.createMany({ data, skipDuplicates: true });
    inserted += count;
  }

  console.log(
    `Seed terminé : ${inserted} événements ajoutés, ${TOTAL_EVENTS - inserted} déjà présents.`,
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
