import 'dotenv/config';
import { createHash, randomBytes, scryptSync } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '../src/generated/prisma/client.js';

const TOTAL_EVENTS = 10_000;
const TOTAL_ORGANIZERS = 50;
// Mot de passe de développement commun à tous les organisateurs du seed.
const SEED_PASSWORD = 'password123';
const BATCH_SIZE = 1_000;

// Trois catégories de billets par événement : [nom, multiplicateur de prix, quantité].
const TICKET_TIERS = [
  { name: 'Standard', priceFactor: 1, quantity: 500 },
  { name: 'Premium', priceFactor: 2, quantity: 150 },
  { name: 'VIP', priceFactor: 4, quantity: 50 },
] as const;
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

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString('hex')}`;
}

function organizerEmail(index: number): string {
  return `organizer-${index + 1}@example.com`;
}

function buildOrganizers(): Prisma.OrganizerCreateManyInput[] {
  // Un seul hash pour tous : scrypt est volontairement lent.
  const password = hashPassword(SEED_PASSWORD);
  return Array.from({ length: TOTAL_ORGANIZERS }, (_, index) => ({
    name: `Organisateur ${index + 1}`,
    email: organizerEmail(index),
    password,
  }));
}

/** UUID dérivé du slug et de la catégorie : un billet n'a pas de clé naturelle unique. */
function ticketId(eventSlug: string, tierName: string): string {
  const hex = createHash('sha1').update(`seed:ticket:${eventSlug}:${tierName}`).digest('hex');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `5${hex.slice(13, 16)}`,
    `8${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}

function buildTickets(
  index: number,
  eventId: string,
  eventSlug: string,
  eventTitle: string,
): Prisma.TicketCreateManyInput[] {
  const basePrice = 10 + (index % 10) * 5;
  return TICKET_TIERS.map((tier) => ({
    id: ticketId(eventSlug, tier.name),
    name: tier.name,
    description: `Billet ${tier.name} pour ${eventTitle}.`,
    price: (basePrice * tier.priceFactor).toFixed(2),
    quantity: tier.quantity,
    eventId,
  }));
}

function buildEvent(index: number, organizerId: string): Prisma.EventCreateManyInput {
  const category = CATEGORIES[index % CATEGORIES.length];
  const theme = THEMES[index % THEMES.length];
  const city = CITIES[index % CITIES.length];

  const title = `${category} ${theme} #${index + 1}`;

  return {
    title,
    slug: slugify(title),
    organizerId,
    location: city,
    date: new Date(BASE_DATE + (index % 730) * DAY_MS),
    description: `${category} sur le thème ${theme.toLowerCase()} à ${city}.`,
  };
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function seedOrganizers(): Promise<string[]> {
  // La clé d'idempotence est l'email (unique).
  await prisma.organizer.createMany({ data: buildOrganizers(), skipDuplicates: true });

  const organizers = await prisma.organizer.findMany({
    where: { email: { in: Array.from({ length: TOTAL_ORGANIZERS }, (_, i) => organizerEmail(i)) } },
    select: { id: true, email: true },
  });
  const idByEmail = new Map(organizers.map(({ id, email }) => [email, id]));

  return Array.from({ length: TOTAL_ORGANIZERS }, (_, index) =>
    idByEmail.get(organizerEmail(index))!,
  );
}

async function main() {
  const organizerIds = await seedOrganizers();
  let inserted = 0;
  let ticketsInserted = 0;

  for (let start = 0; start < TOTAL_EVENTS; start += BATCH_SIZE) {
    const size = Math.min(BATCH_SIZE, TOTAL_EVENTS - start);
    const data = Array.from({ length: size }, (_, offset) =>
      buildEvent(start + offset, organizerIds[(start + offset) % organizerIds.length]),
    );
    const { count } = await prisma.event.createMany({ data, skipDuplicates: true });
    inserted += count;

    // Les événements existent maintenant : on récupère leurs ids par slug.
    const events = await prisma.event.findMany({
      where: { slug: { in: data.map((event) => event.slug) } },
      select: { id: true, slug: true, title: true },
    });
    const bySlug = new Map(events.map((event) => [event.slug, event]));
    const tickets = data.flatMap((event, offset) => {
      const saved = bySlug.get(event.slug)!;
      return buildTickets(start + offset, saved.id, saved.slug, saved.title);
    });
    const { count: ticketCount } = await prisma.ticket.createMany({
      data: tickets,
      skipDuplicates: true,
    });
    ticketsInserted += ticketCount;
  }

  console.log(
    `Seed terminé : ${inserted} événements ajoutés, ${TOTAL_EVENTS - inserted} déjà présents. Billets ajoutés : ${ticketsInserted}.`,
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
